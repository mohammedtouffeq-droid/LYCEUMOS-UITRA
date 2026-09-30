"""
auth.py
-------
Signup and login.
"""
from fastapi import APIRouter, HTTPException, Depends, Request, UploadFile, File, Form
from fastapi.responses import JSONResponse
from schemas import SignupRequest, LoginRequest
from core.rate_limit import check_auth_rate
from core.config import settings
import database
import auth

router = APIRouter()

@router.post("/api/auth/signup")
def signup(request: Request, payload: SignupRequest):
    check_auth_rate(request, "signup", payload.user_id, settings.signup_limit)
    if payload.role not in ("student", "teacher", "parent", "institution_admin", "content_creator"):
        raise HTTPException(status_code=400, detail="Unsupported account role.")
    if len(payload.password) < 8:
        raise HTTPException(status_code=400, detail="Password must be at least 8 characters.")

    pwd_hash, salt = auth.hash_password(payload.password)
    created = database.create_user(payload.user_id, payload.name, payload.role, pwd_hash, salt, getattr(payload, "email", None))
    if created: database.ensure_subscription(payload.user_id)
    if not created:
        raise HTTPException(status_code=400, detail="This User ID is already taken.")

    token = auth.create_token(payload.user_id, payload.role)
    tp=auth.verify_token(token); database.register_security_session(payload.user_id, tp.get("jti") if tp else None, request.client.host if request.client else "", request.headers.get("user-agent",""), (tp.get("exp") if tp else None))
    database.log_login_event(payload.user_id, request.client.host if request.client else "", request.headers.get("user-agent",""), True)
    response=JSONResponse({"message": "Account created", "token": token, "role": payload.role, "name": payload.name})
    response.set_cookie("lyceum_session", token, max_age=auth.TOKEN_EXPIRY_SECONDS, httponly=True, secure=settings.production, samesite="lax")
    return response


@router.post("/api/auth/login")
def login(request: Request, payload: LoginRequest):
    check_auth_rate(request, "login", payload.user_id, settings.login_limit)
    record = database.get_user_auth(payload.user_id)
    if not record or not auth.verify_password(payload.password, record["password_hash"], record["salt"]):
        raise HTTPException(status_code=401, detail="Invalid Username, Email, or password.")
    canonical_user_id = record["user_id"]
    token = auth.create_token(canonical_user_id, record["role"])
    tp=auth.verify_token(token); database.register_security_session(canonical_user_id, tp.get("jti") if tp else None, request.client.host if request.client else "", request.headers.get("user-agent",""), (tp.get("exp") if tp else None))
    database.log_login_event(canonical_user_id, request.client.host if request.client else "", request.headers.get("user-agent",""), True)
    response=JSONResponse({"message": "Login successful", "token": token, "role": record["role"], "name": record["name"], "user_id": canonical_user_id})
    response.set_cookie("lyceum_session", token, max_age=auth.TOKEN_EXPIRY_SECONDS, httponly=True, secure=settings.production, samesite="lax")
    return response


@router.post("/api/auth/logout")
def logout(request: Request, authorization: str | None = None):
    # Header is read explicitly so logout remains usable even when the token
    # is otherwise about to expire. Invalid/expired tokens are harmless.
    from fastapi import Header
    token_header = request.headers.get("authorization", "")
    token = token_header[7:].strip() if token_header.startswith("Bearer ") else request.cookies.get("lyceum_session")
    response = JSONResponse({"message": "Logged out"})
    if token:
        if not auth.revoke_token(token) and settings.production and settings.auth_revoke_redis_required:
            raise HTTPException(status_code=503, detail="Session service unavailable")
    response.delete_cookie("lyceum_session")
    return response
