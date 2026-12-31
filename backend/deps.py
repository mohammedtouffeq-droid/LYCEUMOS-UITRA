"""
deps.py
-------
Shared FastAPI dependencies: who is the caller, and are they a teacher.
Split out of main.py so every router can import from one place instead of
each other.
"""
from typing import Optional
from fastapi import HTTPException, Header, Depends, Request

import auth
import database


def get_current_user(request: Request, authorization: Optional[str] = Header(None)):
    # Web uses a Secure/HttpOnly cookie; native clients can use a bearer token.
    token = None
    if authorization and authorization.startswith("Bearer "):
        token = authorization[7:].strip()
    if not token:
        token = request.cookies.get("lyceum_session")
    if not token:
        raise HTTPException(status_code=401, detail="Login required.")
    user = auth.verify_token(token)
    if not user:
        raise HTTPException(status_code=401, detail="Session expired. Please log in again.")
    # Add current account metadata server-side; never trust role/email from the client.
    record = database.get_user_auth(user["user_id"])
    if not record:
        raise HTTPException(status_code=401, detail="Account no longer exists.")
    user["role"] = record["role"]
    user.update({"email": record.get("email"), "name": record.get("name"), "email_verified": record.get("email_verified")})
    # Server-side daily learning limit. Premium/admin accounts are unlimited.
    # Auth/session/access/usage endpoints remain reachable so a limited user can
    # see why access is blocked and start/stop a session.
    path = request.url.path
    is_control_route = (
        path.startswith("/api/auth/")
        or path.startswith("/api/access/")
        or path.startswith("/api/usage/")
        or path.startswith("/api/identity/")
        or path.startswith("/api/home/")
        or path.startswith("/api/curriculum/")
        or path.startswith("/api/content/")
        or path.startswith("/api/settings/")
        or path.startswith("/api/privacy/")
        or path.startswith("/api/advanced/")
        or path.startswith("/api/study-rooms")
        or path.startswith("/api/personal-path/")
        or path.startswith("/api/os/")
        or path in {"/health", "/metrics"}
    )
    if not is_control_route and user.get("role") != "institution_admin":
        ent = database.get_entitlement(user["user_id"])
        if not ent.get("premium"):
            usage = database.get_learning_usage(user["user_id"])
            if not usage.get("active"):
                # Automatically start a session on the first real learning request.
                # This keeps the limit server-enforced without requiring every client
                # to remember a separate start call. If the daily/cooldown limit is
                # reached, fail closed with a clear message.
                try:
                    database.start_learning_session(user["user_id"])
                    usage = database.get_learning_usage(user["user_id"])
                except ValueError as exc:
                    raise HTTPException(status_code=429, detail={"code":"LEARNING_LIMIT","message":str(exc),"usage":usage})
    try:
        database.touch_security_session(user.get("jti"))
    except Exception:
        pass
    return user


def get_optional_user(request: Request, authorization: Optional[str] = Header(None)):
    try:
        return get_current_user(request, authorization)
    except HTTPException:
        return None


def get_current_user_optional(request: Request, authorization: Optional[str] = Header(None)) -> dict:
    """Returns the authenticated user or a structured guest user context with request metadata."""
    user = get_optional_user(request, authorization)
    if user:
        return user
    client_ip = "127.0.0.1"
    if request.client:
        client_ip = request.client.host
    forwarded = request.headers.get("x-forwarded-for")
    if forwarded:
        client_ip = forwarded.split(",")[0].strip()
    guest_header = request.headers.get("x-lyceum-guest-id") or request.cookies.get("lyceum_guest_id")
    import hashlib
    raw_ident = f"{guest_header or ''}:{client_ip}"
    guest_hash = hashlib.sha256(raw_ident.encode()).hexdigest()[:12]
    return {
        "user_id": f"guest_{guest_hash}",
        "role": "guest",
        "name": "Guest Scholar",
        "guest": True,
        "ip": client_ip,
        "is_authenticated": False,
    }


def get_current_user_or_guest(request: Request, authorization: Optional[str] = Header(None)) -> dict:
    return get_current_user_optional(request, authorization)


def require_teacher(user=Depends(get_current_user)):
    if user["role"] != "teacher":
        raise HTTPException(status_code=403, detail="Only teachers can do this.")
    return user



def require_roles(*roles):
    allowed = set(roles)
    def dependency(user=Depends(get_current_user)):
        if user["role"] not in allowed:
            raise HTTPException(status_code=403, detail="Insufficient role for this operation.")
        return user
    return dependency
