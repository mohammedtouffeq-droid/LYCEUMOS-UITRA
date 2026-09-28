from datetime import datetime, timedelta, timezone
import os
from fastapi import APIRouter, Depends, HTTPException
import database
from deps import get_current_user, get_current_user_optional
from schemas import PremiumGrantRequest

router=APIRouter(prefix="/api/access",tags=["access"])
ADMIN_EMAILS={x.strip().lower() for x in os.getenv("LYCEUM_ADMIN_EMAILS", "").split(",") if x.strip()}
# Lyceum now uses time-based access: free users can use every feature, but are
# limited to 3 hours/day; Premium removes the time limit. There is no 70/30
# feature lock anymore.
FEATURES={
    "dashboard": False, "curriculum": False, "basic_practice": False,
    "progress": False, "flashcards": False, "gamification": False,
    "basic_resources": False, "tutor": False, "vision": False, "sandbox": False,
    "standards_export": False,
}

def is_admin(user):
    role = user.get("role")
    if role in {"institution_admin", "platform_admin"}:
        return True
    email = (user.get("email") or "").strip().lower()
    return bool(user.get("email_verified")) and email in ADMIN_EMAILS

def require_feature(feature):
    def dep(user=Depends(get_current_user_optional)):
        # Feature access is available to every account and guest scholars.
        # Ensure user exists in db if needed
        uid = user.get("user_id")
        if uid and not database.get_user_auth(uid):
            try:
                database.create_user(uid, user.get("name", "Scholar Guest"), f"{uid}@guest.local", "guestpass", "salt", user.get("role", "student"))
            except Exception:
                pass
        return user
    return dep

@router.get("/me")
def my_access(user=Depends(get_current_user)):
    ent=database.get_entitlement(user["user_id"])
    return {**ent,"feature_access_percent":100,"free_feature_percent":100,"locked_feature_percent":0,"premium_feature_percent":100,"features":{k:True for k in FEATURES},"time_limit":None if ent.get("premium") else {"daily_minutes":180,"max_sessions":4,"max_continuous_minutes":60,"cooldown_minutes":180}}

@router.post("/admin/grant-premium")
def grant_premium(payload:PremiumGrantRequest,user=Depends(get_current_user)):
    if not is_admin(user): raise HTTPException(403,"Admin access required")
    if not payload.lifetime and not payload.duration_days: raise HTTPException(400,"Choose duration_days or lifetime=true")
    now=datetime.now(timezone.utc); expires=None if payload.lifetime else now+timedelta(days=payload.duration_days)
    grant_id=database.add_premium_grant(payload.email,user.get("email") or user["user_id"],now.isoformat(),expires.isoformat() if expires else None,payload.reason)
    return {"grant_id":grant_id,"email":payload.email.lower(),"premium":True,"expires_at":expires.isoformat() if expires else None}

@router.get("/admin/check/{email}")
def check_grant(email:str,user=Depends(get_current_user)):
    if not is_admin(user): raise HTTPException(403,"Admin access required")
    grant=database.get_active_grant(email)
    return {"email":email.lower(),"active":bool(grant),"grant":grant}

@router.get("/admin/grants")
def list_grants(user=Depends(get_current_user)):
    if not is_admin(user): raise HTTPException(403,"Admin access required")
    from sqlalchemy import select
    with database.engine.connect() as conn:
        rows=conn.execute(select(database.premium_grants).order_by(database.premium_grants.c.id.desc())).mappings().all()
    return {"grants":[dict(r) for r in rows]}
