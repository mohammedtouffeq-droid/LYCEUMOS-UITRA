"""
auth.py
-------
Unified authentication: Username/Password, 6-Digit Email OTP (Resend/SMTP),
Google OAuth ID-Token Exchange, Session Identity (/api/auth/me), and Logout.
"""
import hashlib
import json
import os
import re
import secrets
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timedelta, timezone
from typing import Callable

from fastapi import APIRouter, HTTPException, Depends, Request
from fastapi.responses import JSONResponse
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import insert, select, update

from schemas import SignupRequest, LoginRequest
from core.rate_limit import check_auth_rate
from core.config import settings
from database import core
from database.schema_core import users
from database.school import email_otp_codes
from deps import get_current_user
from services import email_delivery
import database
import auth

router = APIRouter()

_GOOGLE_CLIENT_ID_DEFAULT = "164605478312-h5m63715o7vbbd5go05gu2g45kmk05ht.apps.googleusercontent.com"
_google_verifier_hook: Callable[[str], dict | None] | None = None


def set_google_verifier_hook(fn: Callable[[str], dict | None] | None) -> None:
    global _google_verifier_hook
    _google_verifier_hook = fn


def _sha256(raw: str) -> str:
    return hashlib.sha256(raw.encode("utf-8")).hexdigest()


def _now_dt() -> datetime:
    return datetime.now(timezone.utc)


def _parse_iso(val: str) -> datetime:
    dt = datetime.fromisoformat(val.replace("Z", "+00:00"))
    return dt if dt.tzinfo else dt.replace(tzinfo=timezone.utc)


def _find_or_create_verified_email_user(email: str, display_name: str | None = None) -> tuple[dict, bool]:
    """Find an existing canonical Lyceum user by verified email or create a student account.
    Never grants institutional roles automatically; those require explicit school enrollment/invite."""
    email_norm = email.strip().lower()
    now = _now_dt().isoformat()
    with core.engine.begin() as db:
        existing = db.execute(
            select(users.c.user_id, users.c.name, users.c.email, users.c.role)
            .where(users.c.email == email_norm)
        ).mappings().first()
        if existing:
            db.execute(
                update(users).where(users.c.user_id == existing["user_id"]).values(email_verified=1)
            )
            return dict(existing), False

        # Derive clean unique user_id from email prefix
        prefix = re.sub(r"[^a-z0-9_]", "", email_norm.split("@")[0].lower())[:24] or "learner"
        uid = prefix
        if db.execute(select(users.c.user_id).where(users.c.user_id == uid)).first():
            uid = f"{prefix}_{secrets.token_hex(3)}"
        clean_name = (display_name or email_norm.split("@")[0]).strip()[:80] or "Lyceum Scholar"
        # Random unguessable password for passwordless/Google accounts; user can set one anytime via recovery
        pw_hash, pw_salt = auth.hash_password(secrets.token_urlsafe(32))
        db.execute(
            insert(users).values(
                user_id=uid,
                email=email_norm,
                email_verified=1,
                name=clean_name,
                role="student",
                password_hash=pw_hash,
                salt=pw_salt,
                created_at=now,
            )
        )
    database.ensure_subscription(uid)
    return {"user_id": uid, "name": clean_name, "email": email_norm, "role": "student"}, True


def _issue_session_response(request: Request, user_record: dict, message: str, is_new: bool = False) -> JSONResponse:
    uid = user_record["user_id"]
    role = user_record["role"]
    token = auth.create_token(uid, role)
    tp = auth.verify_token(token)
    database.register_security_session(
        uid,
        tp.get("jti") if tp else None,
        request.client.host if request.client else "",
        request.headers.get("user-agent", ""),
        (tp.get("exp") if tp else None),
    )
    database.log_login_event(
        uid,
        request.client.host if request.client else "",
        request.headers.get("user-agent", ""),
        True,
    )
    response = JSONResponse(
        {
            "message": message,
            "token": token,
            "role": role,
            "name": user_record["name"],
            "user_id": uid,
            "email": user_record.get("email"),
            "is_new": is_new,
        }
    )
    response.set_cookie(
        "lyceum_session",
        token,
        max_age=auth.TOKEN_EXPIRY_SECONDS,
        httponly=True,
        secure=settings.production,
        samesite="lax",
    )
    return response


@router.get("/api/auth/me")
def auth_me(user=Depends(get_current_user)):
    uid = user["user_id"]
    with core.engine.connect() as db:
        row = db.execute(
            select(users.c.user_id, users.c.name, users.c.email, users.c.role, users.c.email_verified)
            .where(users.c.user_id == uid)
        ).mappings().first()
    if not row:
        raise HTTPException(status_code=401, detail="Account not found.")
    return {
        "authenticated": True,
        "user_id": row["user_id"],
        "name": row["name"],
        "email": row["email"],
        "role": row["role"],
        "email_verified": bool(row["email_verified"]),
    }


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

    return _issue_session_response(
        request,
        {"user_id": payload.user_id, "name": payload.name, "role": payload.role, "email": getattr(payload, "email", None)},
        "Account created",
        is_new=True,
    )


@router.post("/api/auth/login")
def login(request: Request, payload: LoginRequest):
    check_auth_rate(request, "login", payload.user_id, settings.login_limit)
    record = database.get_user_auth(payload.user_id)
    if not record or not auth.verify_password(payload.password, record["password_hash"], record["salt"]):
        raise HTTPException(status_code=401, detail="Invalid Username, Email, or password.")
    return _issue_session_response(request, record, "Login successful")


class EmailOtpRequestInput(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    email: str = Field(min_length=5, max_length=254)


class EmailOtpVerifyInput(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    email: str = Field(min_length=5, max_length=254)
    code: str = Field(pattern=r"^\d{6}$")
    name: str | None = Field(default=None, max_length=80)


class GoogleExchangeInput(BaseModel):
    model_config = ConfigDict(extra="forbid")
    id_token: str = Field(min_length=20, max_length=4096)


@router.post("/api/auth/email-otp/request")
def request_email_otp(request: Request, body: EmailOtpRequestInput):
    email_norm = body.email.strip().lower()
    if not re.match(r"^[^\s@]+@[^\s@]+\.[^\s@]+$", email_norm):
        raise HTTPException(status_code=400, detail="Please enter a valid email address.")
    check_auth_rate(request, "login", email_norm, settings.login_limit)

    status = email_delivery.get_email_delivery_status()
    if settings.production and not status["configured"]:
        raise HTTPException(
            status_code=503,
            detail="Email OTP delivery is not configured yet. Sign in with password or configure RESEND_API_KEY / SMTP.",
        )

    code = f"{secrets.randbelow(900000) + 100000:06d}"
    now = _now_dt()
    expires = (now + timedelta(minutes=10)).isoformat()
    with core.engine.begin() as db:
        db.execute(
            insert(email_otp_codes).values(
                email=email_norm,
                code_hash=_sha256(f"{email_norm}:{code}"),
                expires_at=expires,
                used_at=None,
                attempts=0,
                created_at=now.isoformat(),
            )
        )

    delivery = email_delivery.send_email(
        email_norm,
        "Your Lyceum 6-digit sign-in code",
        f"Your Lyceum verification code is {code}.\n\nThis code expires in 10 minutes. Do not share it with anyone.",
    )
    if settings.production and not delivery.get("delivered"):
        raise HTTPException(status_code=502, detail="Could not send verification email. Please try again.")

    return {
        "requested": True,
        "delivered": bool(delivery.get("delivered")),
        "provider": delivery.get("provider", "none"),
        "message": "If email delivery is active, a 6-digit sign-in code has been sent to your inbox (valid 10 minutes).",
    }


@router.post("/api/auth/email-otp/verify")
def verify_email_otp(request: Request, body: EmailOtpVerifyInput):
    email_norm = body.email.strip().lower()
    check_auth_rate(request, "login", email_norm, settings.login_limit)
    now = _now_dt()
    expected_hash = _sha256(f"{email_norm}:{body.code.strip()}")

    with core.engine.begin() as db:
        row = db.execute(
            select(email_otp_codes)
            .where(email_otp_codes.c.email == email_norm, email_otp_codes.c.used_at.is_(None))
            .order_by(email_otp_codes.c.id.desc())
            .limit(1)
        ).mappings().first()
        if not row or _parse_iso(row["expires_at"]) <= now or int(row["attempts"]) >= 5:
            raise HTTPException(status_code=401, detail="Invalid or expired 6-digit verification code.")
        if not secrets.compare_digest(row["code_hash"], expected_hash):
            db.execute(
                update(email_otp_codes)
                .where(email_otp_codes.c.id == row["id"])
                .values(attempts=int(row["attempts"]) + 1)
            )
            raise HTTPException(status_code=401, detail="Invalid or expired 6-digit verification code.")
        db.execute(
            update(email_otp_codes)
            .where(email_otp_codes.c.id == row["id"])
            .values(used_at=now.isoformat())
        )

    user_rec, is_new = _find_or_create_verified_email_user(email_norm, body.name)
    return _issue_session_response(request, user_rec, "Email verified and signed in", is_new=is_new)


@router.post("/api/auth/google/exchange")
def google_exchange(request: Request, body: GoogleExchangeInput):
    """Verify Google ID token and issue unified Lyceum session JWT."""
    check_auth_rate(request, "login", "google_oauth", settings.login_limit)
    expected_aud = os.environ.get("GOOGLE_CLIENT_ID") or os.environ.get("NEXT_PUBLIC_GOOGLE_CLIENT_ID") or _GOOGLE_CLIENT_ID_DEFAULT

    if _google_verifier_hook is not None:
        info = _google_verifier_hook(body.id_token)
    else:
        url = f"https://oauth2.googleapis.com/tokeninfo?id_token={urllib.parse.quote(body.id_token, safe='')}"
        try:
            with urllib.request.urlopen(url, timeout=8) as resp:
                info = json.loads(resp.read().decode("utf-8")) if resp.status == 200 else None
        except (urllib.error.URLError, ValueError):
            raise HTTPException(status_code=502, detail="Google authentication service unavailable.")

    if not info or info.get("aud") != expected_aud:
        raise HTTPException(status_code=401, detail="Invalid Google credential audience.")
    if str(info.get("email_verified", "")).lower() != "true" or not info.get("email"):
        raise HTTPException(status_code=401, detail="Verified Google email is required.")
    try:
        exp_ts = int(info.get("exp", 0))
    except (TypeError, ValueError):
        exp_ts = 0
    if exp_ts <= int(_now_dt().timestamp()):
        raise HTTPException(status_code=401, detail="Google credential has expired.")

    verified_email = str(info["email"]).strip().lower()
    verified_name = str(info.get("name") or info.get("given_name") or verified_email.split("@")[0])
    user_rec, is_new = _find_or_create_verified_email_user(verified_email, verified_name)
    return _issue_session_response(request, user_rec, "Google sign-in successful", is_new=is_new)


@router.post("/api/auth/logout")
def logout(request: Request, authorization: str | None = None):
    token_header = request.headers.get("authorization", "")
    token = token_header[7:].strip() if token_header.startswith("Bearer ") else request.cookies.get("lyceum_session")
    response = JSONResponse({"message": "Logged out"})
    if token:
        if not auth.revoke_token(token) and settings.production and settings.auth_revoke_redis_required:
            raise HTTPException(status_code=503, detail="Session service unavailable")
    response.delete_cookie("lyceum_session")
    return response
