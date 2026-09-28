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
    ent = database.get_entitlement(user["user_id"])
    if ent.get("premium"):
        return {"limited": False, "premium": True, "message": "Premium learning is unlimited."}
    return {"limited": True, "premium": False, **database.get_learning_usage(user["user_id"])}

@router.post("/start")
def usage_start(user=Depends(get_current_user)):
    ent = database.get_entitlement(user["user_id"])
    if ent.get("premium"):
        return {"limited": False, "premium": True, "message": "Premium learning is unlimited."}
    try:
        session = database.start_learning_session(user["user_id"])
    except ValueError as exc:
        raise HTTPException(429, detail={"code":"LEARNING_LIMIT","message":str(exc),"retry_after_seconds":10800})
    return {"limited": True, "premium": False, **session, **database.get_learning_usage(user["user_id"])}

@router.post("/heartbeat/{session_id}")
def usage_heartbeat(session_id: int, user=Depends(get_current_user)):
    ent = database.get_entitlement(user["user_id"])
    if ent.get("premium"):
        return {"limited": False, "premium": True}
    try:
        result = database.heartbeat_learning_session(user["user_id"], session_id)
    except ValueError as exc:
        raise HTTPException(409, detail={"code":"SESSION_ENDED","message":str(exc)})
    return {"limited": True, "premium": False, **result, **database.get_learning_usage(user["user_id"])}

@router.post("/stop/{session_id}")
def usage_stop(session_id: int, user=Depends(get_current_user)):
    ent = database.get_entitlement(user["user_id"])
    if ent.get("premium"):
        return {"limited": False, "premium": True}
    return {"limited": True, "premium": False, **database.stop_learning_session(user["user_id"], session_id), **database.get_learning_usage(user["user_id"])}
