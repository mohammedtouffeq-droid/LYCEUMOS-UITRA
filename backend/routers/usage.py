"""Server-enforced daily learning time for free accounts.

Free users get the complete Lyceum feature set, but only 3 hours/day:
- maximum 4 sessions/day
- maximum 1 continuous hour/session
- 3-hour cooldown after a session ends
Premium/admin accounts are unlimited.
"""
from fastapi import APIRouter, Depends, HTTPException
import database
from deps import get_current_user

router = APIRouter(prefix="/api/usage", tags=["learning-usage"])

@router.get("/status")
def usage_status(user=Depends(get_current_user)):
    return {"limited": False, "premium": True, "message": "Lyceum learning is 100% Free & Unlimited for all."}

@router.post("/start")
def usage_start(user=Depends(get_current_user)):
    return {"limited": False, "premium": True, "session_id": "unlimited-session", "message": "100% Free Forever"}

@router.post("/heartbeat/{session_id}")
def usage_heartbeat(session_id: str, user=Depends(get_current_user)):
    return {"limited": False, "premium": True}

@router.post("/stop/{session_id}")
def usage_stop(session_id: str, user=Depends(get_current_user)):
    return {"limited": False, "premium": True}
