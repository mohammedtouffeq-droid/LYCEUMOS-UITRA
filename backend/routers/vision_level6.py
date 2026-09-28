"""Level 6 Vision & Diagram Understanding API."""
from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from deps import get_current_user
from routers.entitlements import require_feature
import database
from services.vision_level6 import CAPABILITIES, MAX_BYTES, analyze_level6

router = APIRouter()

@router.get("/api/vision/level6/capabilities")
def level6_capabilities(user=Depends(get_current_user)):
    return {"level": 6, "name": "Vision & Diagram Understanding", "capabilities": CAPABILITIES}

@router.post("/api/vision/level6/analyze")
async def level6_analyze(
    file: UploadFile = File(...),
    question: str = Form(default=""),
    user=Depends(require_feature("vision")),
):
    if user.get("role") != "student":
        raise HTTPException(status_code=403, detail="Only students can use Level 6 Vision.")
    content = await file.read()
    if len(content) > MAX_BYTES:
        raise HTTPException(status_code=413, detail="Image is too large. Maximum 12 MB.")
    content_type = (file.content_type or "").lower()
    if not content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="Please upload a JPG, PNG, WEBP, or other supported image.")
    try:
        result = analyze_level6(content, question.strip(), filename=file.filename or "image")
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except Exception as exc:
        raise HTTPException(status_code=503, detail=f"Level 6 Vision unavailable: {exc}")
    database.log_study_session(user["user_id"], "vision_level6", question[:150])
    database.log_learning_event(user["user_id"], "vision_level6_analysis", "study_session")
    return result
