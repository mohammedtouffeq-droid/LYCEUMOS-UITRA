"""AI Brain API: one student-facing control surface for Lyceum intelligence."""
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from deps import get_current_user
import ai_brain as brain_service
import database

router = APIRouter()

class PlanRequest(BaseModel):
    daily_minutes: int = Field(default=30, ge=10, le=240)

class GroundedRequest(BaseModel):
    question: str = Field(min_length=1, max_length=10000)
    note_id: int | None = Field(default=None, gt=0)
    level: str = "intermediate"

class SummaryRequest(BaseModel):
    text: str = Field(min_length=1, max_length=50000)
    style: str = "exam"


def student(user):
    if user.get("role") != "student":
        raise HTTPException(status_code=403, detail="Students only.")
    return user["user_id"]

@router.get("/api/ai/brain/overview")
def overview(user=Depends(get_current_user)):
    return brain_service.brain_overview(student(user))

@router.post("/api/ai/brain/study-plan")
def study_plan(payload: PlanRequest, user=Depends(get_current_user)):
    uid = student(user)
    database.log_learning_event(uid, "ai_study_plan_viewed", "ai_brain")
    return brain_service.study_plan(uid, payload.daily_minutes)

@router.get("/api/ai/brain/revision-plan")
def revision_plan(user=Depends(get_current_user)):
    return brain_service.revision_plan(student(user))

@router.get("/api/ai/brain/mistakes")
def mistakes(user=Depends(get_current_user)):
    return brain_service.mistakes(student(user))

@router.get("/api/ai/brain/recommendations")
def recommendations(user=Depends(get_current_user)):
    return brain_service.recommendations(student(user))

@router.post("/api/ai/brain/grounded-answer")
def grounded_answer(payload: GroundedRequest, user=Depends(get_current_user)):
    try:
        return brain_service.grounded_answer(student(user), payload.question, payload.note_id, payload.level)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

@router.post("/api/ai/brain/summarize")
def summarize(payload: SummaryRequest, user=Depends(get_current_user)):
    try:
        return brain_service.summarize(student(user), payload.text, payload.style)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
