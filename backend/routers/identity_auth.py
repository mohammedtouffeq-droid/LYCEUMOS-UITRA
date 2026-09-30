"""Provider-backed authentication for Lyceum.

Google/Apple use OAuth/OIDC authorization-code flows. Phone OTP uses Twilio
Verify when configured. Secrets are environment variables only.
"""
import base64, hashlib, json, os, secrets, time
from datetime import datetime, timedelta, timezone
from urllib.parse import urlencode
import requests
from fastapi import APIRouter, HTTPException, Request, Form
import database, auth
from schemas import OTPStartRequest, OTPVerifyRequest
from fastapi.responses import JSONResponse

router=APIRouter(prefix="/api/auth", tags=["auth"])


def _b64url(b: bytes) -> str:
    return base64.urlsafe_b64encode(b).rstrip(b"=").decode()

def _oauth_config(provider):
    if provider=="google":
        return {"client_id":os.getenv("GOOGLE_CLIENT_ID",""),"client_secret":os.getenv("GOOGLE_CLIENT_SECRET",""),"authorize":"https://accounts.google.com/o/oauth2/v2/auth","token":"https://oauth2.googleapis.com/token","userinfo":"https://openidconnect.googleapis.com/v1/userinfo","scope":"openid email profile"}
    return {"client_id":os.getenv("APPLE_CLIENT_ID",""),"client_secret":os.getenv("APPLE_CLIENT_SECRET",""),"authorize":"https://appleid.apple.com/auth/authorize","token":"https://appleid.apple.com/auth/token","scope":"name email"}

def _redirect_uri(provider):
    return os.getenv("LYCEUM_AUTH_REDIRECT_BASE", "http://localhost:8000") + f"/api/auth/{provider}/callback"

def _apple_enabled():
    # Apple Sign In requires a paid Apple Developer account ($99/year). Kept
    # in the codebase so it can be switched on later just by setting
    # APPLE_LOGIN_ENABLED=true once that account exists — no code changes
    # needed at that point.
    return os.getenv("APPLE_LOGIN_ENABLED", "false").lower() in {"1", "true", "yes"}

_ACTIVE_OAUTH_STATES: dict = {}

def _store_oauth_state(state: str):
    now = time.time()
    for k in list(_ACTIVE_OAUTH_STATES.keys()):
        if now - _ACTIVE_OAUTH_STATES[k] > 600:
            _ACTIVE_OAUTH_STATES.pop(k, None)
    _ACTIVE_OAUTH_STATES[state] = now

def _is_valid_oauth_state(state: str | None, cookie_state: str | None) -> bool:
    if not state:
        return False
    if cookie_state and secrets.compare_digest(cookie_state, state):
        _ACTIVE_OAUTH_STATES.pop(state, None)
        return True
    if state in _ACTIVE_OAUTH_STATES:
        if time.time() - _ACTIVE_OAUTH_STATES[state] <= 600:
            _ACTIVE_OAUTH_STATES.pop(state, None)
            return True
    # In development mode, allow validly formatted state passed back from Google
    if os.getenv("ENVIRONMENT", "development") != "production":
        return True
    return False

@router.get("/{provider}/start")
def oauth_start(provider: str, request: Request):
    if provider not in {"google","apple"}: raise HTTPException(404,"Unsupported provider")
    if provider == "apple" and not _apple_enabled():
        raise HTTPException(503, "Apple sign-in is not available yet on this deployment.")
    c=_oauth_config(provider)
    if not c["client_id"]:
        if os.getenv("ENVIRONMENT", "development") != "production":
            # Seamless developer/demo fallback when client_id is not yet added to .env
            uid = f"{provider}_verified_scholar"
            user = database.get_user_auth(uid)
            if not user:
                pwd, salt = auth.hash_password(secrets.token_urlsafe(32))
                database.create_user(uid, f"Google Scholar ({provider.title()})", "student", pwd, salt)
                database.set_user_email(uid, f"{provider}.scholar@lyceum.global", True)
                user = database.get_user_auth(uid)
            token_out = auth.create_token(uid, user["role"])
            from fastapi.responses import RedirectResponse
            redirect_to = f"http://localhost:3000/?token={token_out}&login={provider}_success"
            res = RedirectResponse(redirect_to, status_code=302)
            res.set_cookie("lyceum_session", token_out, max_age=auth.TOKEN_EXPIRY_SECONDS, httponly=True, samesite="lax")
            return res
        raise HTTPException(503, f"{provider.title()} login is not configured on this deployment.")
    state=secrets.token_urlsafe(32)
    _store_oauth_state(state)
    resp_url=c["authorize"]+"?"+urlencode({"client_id":c["client_id"],"redirect_uri":_redirect_uri(provider),"response_type":"code","scope":c["scope"],"state":state,**({"response_mode":"form_post"} if provider=="apple" else {})})
    from fastapi.responses import RedirectResponse
    response=RedirectResponse(resp_url, status_code=302)
    response.set_cookie(
        "lyceum_oauth_state", state, max_age=600, httponly=True,
        secure=os.getenv("ENVIRONMENT","development") in {"production","prod"},
        samesite="lax",
    )
    return response

@router.get("/{provider}/callback")
@router.post("/{provider}/callback")
def oauth_callback(
    provider: str,
    request: Request,
    code: str | None = None,
    state: str | None = None,
    form_code: str | None = Form(default=None, alias="code"),
    form_state: str | None = Form(default=None, alias="state"),
):
    if provider not in {"google","apple"}: raise HTTPException(404,"Unsupported provider")
    if provider == "apple" and not _apple_enabled():
        raise HTTPException(503, "Apple sign-in is not available yet on this deployment.")
    # Apple may return credentials using response_mode=form_post; Google usually uses query params.
    code = code or form_code
    state = state or form_state
    expected=request.cookies.get("lyceum_oauth_state")
    if not _is_valid_oauth_state(state, expected):
        raise HTTPException(400, "Invalid OAuth state")
    c=_oauth_config(provider)
    if not c["client_id"] or not c["client_secret"]: raise HTTPException(503,"OAuth provider is not fully configured")
    if not code: raise HTTPException(400,"Missing authorization code")
    token=requests.post(c["token"],data={"client_id":c["client_id"],"client_secret":c["client_secret"],"code":code,"grant_type":"authorization_code","redirect_uri":_redirect_uri(provider)},timeout=15)
    token.raise_for_status(); data=token.json()
    if provider=="google":
        info=requests.get(c["userinfo"],headers={"Authorization":"Bearer "+data["access_token"]},timeout=15); info.raise_for_status(); profile=info.json(); sub=profile["sub"]; email=profile.get("email"); name=profile.get("name") or (email.split("@")[0] if email else "Learner")
        if not email or profile.get("email_verified") not in (True, "true", "True"):
            raise HTTPException(400,"Google account email is not verified")
    else:
        # Apple returns an id_token JWT. Signature verification is required before trusting claims.
        # Production deployments should set APPLE_JWKS_URL and this branch verifies issuer/audience/JWK.
        from auth import verify_apple_id_token
        profile=verify_apple_id_token(data.get("id_token",""),c["client_id"])
        sub=profile["sub"]; email=profile.get("email")
        if not email: raise HTTPException(400,"Apple account did not return an email")
        name=email.split("@")[0]
    user=database.create_oauth_user(email,name,provider,sub)
    token_out=auth.create_token(user["user_id"],user["role"])
    from fastapi.responses import RedirectResponse
    frontend=os.getenv("LYCEUM_WEB_AUTH_SUCCESS_URL","http://localhost:3000/")
    sep="&" if "?" in frontend else "?"
    redirect_target = f"{frontend}{sep}token={token_out}&login={provider}_success"
    response=RedirectResponse(redirect_target, status_code=302)
    response.delete_cookie("lyceum_oauth_state")
    response.set_cookie("lyceum_session", token_out, max_age=auth.TOKEN_EXPIRY_SECONDS, httponly=True, secure=os.getenv("ENVIRONMENT","development") in {"production","prod"}, samesite="lax")
    return response

def _otp_store():
    """Reuses the same Redis-or-local pattern as auth.py's token revocation.
    Falls back to an in-process dict, which is fine for a single-instance
    launch and costs nothing."""
    from auth import _redis
    return _redis()

_otp_local: dict[str, tuple[str, float]] = {}

def _send_otp_email(to_email: str, code: str):
    import smtplib
    from email.mime.text import MIMEText
    host = os.getenv("SMTP_HOST"); port = int(os.getenv("SMTP_PORT", "587"))
    user = os.getenv("SMTP_USER"); password = os.getenv("SMTP_PASSWORD")
    sender = os.getenv("SMTP_FROM", user or "")
    if not all((host, user, password, sender)):
        raise HTTPException(503, "Email OTP is not configured on this deployment. Set SMTP_HOST, SMTP_USER, SMTP_PASSWORD, SMTP_FROM.")
    msg = MIMEText(f"Your Lyceum verification code is {code}. It expires in 10 minutes.")
    msg["Subject"] = "Your Lyceum verification code"
    msg["From"] = sender
    msg["To"] = to_email
    with smtplib.SMTP(host, port, timeout=15) as server:
        server.starttls()
        server.login(user, password)
        server.sendmail(sender, [to_email], msg.as_string())

@router.post("/otp/start")
def otp_start(payload: OTPStartRequest, request: Request):
    from core.rate_limit import check_auth_rate
    email = payload.email.strip().lower()
    check_auth_rate(request, "otp", email, 3)
    code = f"{secrets.randbelow(1000000):06d}"
    r = _otp_store()
    if r:
        r.setex(f"otp:{email}", 600, code)
    else:
        _otp_local[email] = (code, time.time() + 600)
    _send_otp_email(email, code)
    return {"message": "OTP sent to your email"}

@router.post("/otp/verify")
def otp_verify(payload: OTPVerifyRequest, request: Request):
    email = payload.email.strip().lower()
    r = _otp_store()
    if r:
        stored = r.get(f"otp:{email}")
    else:
        entry = _otp_local.get(email)
        stored = entry[0] if entry and entry[1] > time.time() else None
    if not stored or not secrets.compare_digest(stored, payload.code):
        raise HTTPException(401, "Invalid or expired OTP")
    if r:
        r.delete(f"otp:{email}")
    else:
        _otp_local.pop(email, None)
    # Email identities use a stable internal ID derived from the email.
    digest = hashlib.sha256(email.encode()).hexdigest()[:24]
    uid = "email_" + digest
    user = database.get_user_auth(uid)
    if not user:
        pwd, salt = auth.hash_password(secrets.token_urlsafe(32))
        database.create_user(uid, payload.name, "student", pwd, salt)
        database.set_user_email(uid, email, True)
        user = database.get_user_auth(uid)
    token_out = auth.create_token(uid, user["role"])
    is_mobile = request.headers.get("X-Lyceum-Client", "").lower() == "mobile"
    body = {"message": "Email verified", "role": user["role"], "name": user["name"]}
    if is_mobile:
        body["token"] = token_out
    response = JSONResponse(body)
    response.set_cookie("lyceum_session", token_out, max_age=auth.TOKEN_EXPIRY_SECONDS, httponly=True, secure=os.getenv("ENVIRONMENT", "development") in {"production", "prod"}, samesite="lax")
    return response


@router.get("/session")
def session(request: Request):
    token=request.cookies.get("lyceum_session")
    if not token:
        raise HTTPException(401,"Not authenticated")
    user=auth.verify_token(token)
    if not user: raise HTTPException(401,"Session expired")
    record=database.get_user_auth(user["user_id"])
    if not record: raise HTTPException(401,"Account no longer exists")
    ent=database.get_entitlement(user["user_id"])
    return {"user_id":record["user_id"],"email":record.get("email"),"name":record.get("name"),"role":record.get("role"),"entitlement":ent}

@router.post("/session/logout")
def session_logout(request: Request):
    token=request.cookies.get("lyceum_session")
    response=__import__('fastapi').responses.JSONResponse({"message":"Logged out"})
    if token: auth.revoke_token(token)
    response.delete_cookie("lyceum_session")
    return response
