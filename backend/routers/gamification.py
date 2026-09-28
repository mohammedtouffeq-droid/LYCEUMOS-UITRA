"""
gamification.py
---------------
XP/levels/streaks/badges, leaderboard, teacher class insights.
"""
from fastapi import APIRouter, HTTPException, Depends, UploadFile, File, Form
from deps import get_current_user, require_teacher
import database

router = APIRouter()

@router.get("/api/me/gamification")
def my_gamification(user=Depends(get_current_user)):
    return database.get_gamification(user["user_id"])


@router.get("/api/leaderboard")
def leaderboard(user=Depends(get_current_user)):
    return database.get_leaderboard(limit=10)
@router.get("/api/teacher/dashboard")
def teacher_dashboard(user=Depends(require_teacher)):
    return database.get_teacher_dashboard(user["user_id"])
