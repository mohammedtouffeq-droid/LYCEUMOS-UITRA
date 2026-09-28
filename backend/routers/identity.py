"""
identity.py
-----------
Account identity beyond login: viewing/editing your own profile, changing
your password, requesting recovery, and searching other learners by
username. Everything here reads/writes the real `users` and `profiles`
tables through database.py — nothing is frontend-only state.
"""
from fastapi import APIRouter, Depends, HTTPException, Request

from deps import get_current_user
from schemas import ProfileUpdateRequest, PasswordChangeRequest, PasswordRecoveryRequest
from core.rate_limit import check_auth_rate
import database
import auth

router = APIRouter(prefix="/api/identity", tags=["identity"])


@router.get("/me")
def me(user=Depends(get_current_user)):
    account = database.get_user_auth(user["user_id"])
    if not account:
        raise HTTPException(status_code=404, detail="Account not found.")
    profile = database.get_profile(user["user_id"])
    return {
        "username": account["user_id"],
        "name": account["name"],
        "email": account.get("email"),
        "role": account["role"],
        "profile": profile,
    }


@router.put("/profile")
def update_profile(payload: ProfileUpdateRequest, user=Depends(get_current_user)):
    fields = payload.model_dump(exclude_unset=True)
    if "profile_visible" in fields and fields["profile_visible"] is not None:
        fields["profile_visible"] = 1 if fields["profile_visible"] else 0
    profile = database.set_profile(user["user_id"], fields)
    database.audit(user["user_id"], "profile_updated", "profile")
    return profile


@router.post("/password/change")
def change_password(request: Request, payload: PasswordChangeRequest, user=Depends(get_current_user)):
    check_auth_rate(request, "password_change", user["user_id"], None)
    record = database.get_user_auth(user["user_id"])
    if not record or not auth.verify_password(payload.current_password, record["password_hash"], record["salt"]):
        raise HTTPException(status_code=401, detail="Current password is incorrect.")
    if payload.new_password == payload.current_password:
        raise HTTPException(status_code=400, detail="New password must be different from the current password.")
    new_hash, new_salt = auth.hash_password(payload.new_password)
    database.update_password(user["user_id"], new_hash, new_salt)
    database.audit(user["user_id"], "password_changed", "account")
    return {"message": "Password updated."}


@router.post("/password/recovery")
def request_password_recovery(request: Request, payload: PasswordRecoveryRequest):
    # Always rate-limited and always returns the same neutral message —
    # this avoids leaking whether a given username/email exists.
    check_auth_rate(request, "password_recovery", payload.username_or_email, None)
    identifier = payload.username_or_email.strip()
    account = database.get_user_auth(identifier) if identifier else None
    if not account and "@" in identifier:
        account = database.find_user_by_email(identifier)
    if account:
        # No SMTP sender is configured in this codebase yet (same limitation
        # noted on the email-OTP login flow), so we cannot deliver an email
        # here. We still record the request so it is auditable, and an
        # operator can complete recovery manually until an email sender is
        # wired up.
        database.audit(account["user_id"], "password_recovery_requested", "account")
    return {"message": "If an account matches, recovery instructions will be sent once email delivery is configured."}


@router.get("/users/search")
def search_users(q: str = "", user=Depends(get_current_user)):
    results = database.search_users(q, exclude_user_id=user["user_id"], limit=10)
    return {"results": results}
