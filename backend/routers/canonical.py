"""Canonical, non-versioned API surface for the consolidated platform.

Legacy V1–V19 routes stay mounted for compatibility. New clients should use
this domain-oriented surface so the product no longer grows by version files.
"""
from fastapi import APIRouter, Depends
from deps import get_current_user
from services.global_engine import build_career_navigator
import database

router = APIRouter(prefix="/api/v1", tags=["canonical"])

@router.get("/me")
def me(user=Depends(get_current_user)):
    return database.get_user(user["user_id"]) or user

@router.get("/learning/analytics")
def learning_analytics(user=Depends(get_current_user)):
    return database.get_topic_analytics(user["user_id"])

@router.get("/career/navigator")
def career_navigator(user=Depends(get_current_user)):
    return build_career_navigator(user["user_id"])

@router.get("/courses")
def courses(user=Depends(get_current_user)):
    return database.list_courses()

@router.get("/search")
def search(q: str, user=Depends(get_current_user)):
    return {"query": q, "results": database.search_global_content(q.strip(), "en", 50, 0)}
