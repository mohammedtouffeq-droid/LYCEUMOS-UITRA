"""
vision.py
---------
[V5] Multimodal Study Lab — image upload + AI analysis.
"""
from fastapi import APIRouter, HTTPException, Depends, UploadFile, File, Form
from deps import get_current_user
from routers.entitlements import require_feature
import ai_multimodal
import database

router = APIRouter()

@router.post("/api/vision/analyze")
async def analyze_study_image(file: UploadFile = File(...), question: str = Form(default=""), user=Depends(require_feature("vision"))):
    if user["role"] != "student":
        raise HTTPException(status_code=403, detail="Only students can use Study Vision.")
    content = await file.read()
    try:
        result = ai_multimodal.analyze_image(content, file.content_type or "", question)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    database.log_study_session(user["user_id"], "vision", question[:150])
    database.log_learning_event(user["user_id"], "vision_analysis", "study_session")
    return result

@router.get("/api/me/study-sessions")
def study_sessions(user=Depends(get_current_user)):
    if user["role"] != "student":
        raise HTTPException(status_code=403, detail="Students only.")
    return database.get_study_session_stats(user["user_id"])
