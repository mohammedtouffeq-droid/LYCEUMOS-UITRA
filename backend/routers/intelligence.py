"""
intelligence.py
---------------
[V6] Mastery map, smart study plan, personal study goals.
"""
from fastapi import APIRouter, HTTPException, Depends, UploadFile, File, Form
from schemas import GoalCreateRequest
from deps import get_current_user
import database

router = APIRouter()

@router.get("/api/me/mastery")
def my_mastery(user=Depends(get_current_user)):
    if user["role"] != "student":
        raise HTTPException(status_code=403, detail="Students only.")
    return {"topics": database.get_mastery_map(user["user_id"])}

@router.get("/api/me/study-plan")
def my_study_plan(user=Depends(get_current_user)):
    if user["role"] != "student":
        raise HTTPException(status_code=403, detail="Students only.")
    database.log_study_session(user["user_id"], "planner", "smart-plan")
    return database.get_smart_study_plan(user["user_id"])

@router.post("/api/me/goals")
def create_goal(payload: GoalCreateRequest, user=Depends(get_current_user)):
    if user["role"] != "student":
        raise HTTPException(status_code=403, detail="Students only.")
    from datetime import date
    try:
        target=date.fromisoformat(payload.target_date)
    except ValueError:
        raise HTTPException(status_code=400, detail="target_date must be YYYY-MM-DD.")
    if target < date.today():
        raise HTTPException(status_code=400, detail="Target date cannot be in the past.")
    goal_id=database.create_study_goal(user["user_id"], payload.title, payload.target_date)
    return {"message":"Goal created","goal_id":goal_id}

@router.get("/api/me/goals")
def get_goals(user=Depends(get_current_user)):
    if user["role"] != "student":
        raise HTTPException(status_code=403, detail="Students only.")
    return database.list_study_goals(user["user_id"])

@router.post("/api/me/goals/{goal_id}/complete")
def complete_goal(goal_id:int,user=Depends(get_current_user)):
    if user["role"] != "student":
        raise HTTPException(status_code=403, detail="Students only.")
    if not database.complete_study_goal(user["user_id"],goal_id):
        raise HTTPException(status_code=404, detail="Goal not found.")
    return {"message":"Goal completed"}
