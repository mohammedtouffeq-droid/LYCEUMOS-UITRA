"""Lyceum future-learning features: one canonical router, no duplicate endpoints."""
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from deps import get_current_user, require_teacher, require_roles
from services import future_learning as future
import database

router=APIRouter(prefix="/api/future", tags=["future-learning"])

class TeamAsk(BaseModel): specialist: str; prompt: str=Field(min_length=3,max_length=8000)
class TranslateRequest(BaseModel): text: str=Field(min_length=1,max_length=12000); source_language:str; target_language:str; level:str="same"
class LabRequest(BaseModel): lab_type:str; parameters:dict={}
class FamilyInvite(BaseModel): student_id:str=Field(min_length=1,max_length=128)
class FamilyAccept(BaseModel): code:str=Field(min_length=10,max_length=100)

@router.get("/learning-twin")
def learning_twin(user=Depends(get_current_user)):
    return future.get_learning_twin(user["user_id"])

@router.get("/ai-team")
def ai_team(user=Depends(get_current_user)):
    return {"specialists":future.AI_TEAM}

@router.post("/ai-team/ask")
def ai_team_ask(payload:TeamAsk,user=Depends(get_current_user)):
    try:return future.ai_team_response(user["user_id"],payload.specialist,payload.prompt)
    except ValueError as e: raise HTTPException(400,str(e))

@router.post("/translate")
def translate(payload:TranslateRequest,user=Depends(get_current_user)):
    return future.translate_learning_content(payload.text,payload.source_language,payload.target_language,payload.level)

@router.get("/experiences")
def experiences(user=Depends(get_current_user)):
    return {"experiences":future.future_experiences,"note":"These manifests define the learning experience contract; a device-specific AR/VR renderer can consume them without changing the learning API."}

@router.post("/labs/simulate")
def simulate(payload:LabRequest,user=Depends(get_current_user)):
    try:return future.simulate_lab(user["user_id"],payload.lab_type,payload.parameters)
    except ValueError as e: raise HTTPException(400,str(e))

@router.get("/skill-passport")
def passport(user=Depends(get_current_user)):
    return future.skill_passport(user["user_id"])

@router.post("/family/invite")
def family_invite(payload:FamilyInvite,user=Depends(require_roles("parent"))):
    student=database.get_user(payload.student_id)
    if not student or student["role"]!="student": raise HTTPException(404,"Student not found.")
    return future.create_family_invite(user["user_id"],payload.student_id)

@router.post("/family/accept")
def family_accept(payload:FamilyAccept,user=Depends(require_roles("parent"))):
    if not future.accept_family_invite(user["user_id"],payload.code): raise HTTPException(400,"Invalid or expired family invite.")
    return {"message":"Family connection activated."}

@router.get("/family/dashboard")
def family_dash(user=Depends(require_roles("parent"))):
    return {"students":future.family_dashboard(user["user_id"])}

@router.post("/teacher-assistant")
def teacher_assistant(payload:dict,user=Depends(require_teacher)):
    title=str(payload.get("title", "Lesson")).strip()[:120]
    subject=str(payload.get("subject", "General")).strip()[:80]
    level=str(payload.get("level", "intermediate")).strip()[:40]
    return {"status":"structured","lesson_plan":{"title":title,"subject":subject,"level":level,"objectives":[f"Explain the core {subject} concept in student-friendly language","Check understanding with retrieval questions","Apply the concept in one practical task"],"activities":["Warm-up retrieval","Mini lesson","Guided practice","Independent check","Exit ticket"],"assessment":["3 recall questions","1 application question","1 reflection prompt"]}}
