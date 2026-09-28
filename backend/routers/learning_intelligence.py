"""
v7.py
-----
[V7] Recommendations, preferences, universal search, learning events, knowledge graph, notifications.
"""
from fastapi import APIRouter, HTTPException, Depends, UploadFile, File, Form
from schemas import PreferenceRequest, ConceptBuildRequest, NotificationCreateRequest
from deps import get_current_user, require_teacher
from services import learning_intelligence as v7_intelligence
from typing import Optional
import database

router = APIRouter()

@router.get("/api/v7/recommendations")
def v7_recommendations(user=Depends(get_current_user)):
    if user["role"] != "student":
        raise HTTPException(status_code=403, detail="Students only.")
    data = v7_intelligence.build_recommendations(database, user["user_id"])
    database.log_learning_event(user["user_id"], "recommendations_viewed", "system")
    return data

@router.get("/api/v7/preferences")
def v7_get_preferences(user=Depends(get_current_user)):
    if user["role"] != "student":
        raise HTTPException(status_code=403, detail="Students only.")
    return database.get_or_create_preferences(user["user_id"])

@router.put("/api/v7/preferences")
def v7_update_preferences(payload: PreferenceRequest, user=Depends(get_current_user)):
    if user["role"] != "student":
        raise HTTPException(status_code=403, detail="Students only.")
    if payload.preferred_level not in ("basic", "intermediate", "advanced"):
        raise HTTPException(status_code=400, detail="preferred_level must be basic, intermediate, or advanced.")
    return database.update_preferences(user["user_id"], payload.preferred_level, payload.daily_minutes, payload.language)

@router.get("/api/v7/search")
def v7_search(q: str, user=Depends(get_current_user)):
    q = q.strip()
    if len(q) < 2 or len(q) > 100:
        raise HTTPException(status_code=400, detail="Search query must be 2–100 characters.")
    return {"query": q, "results": database.search_learning_content(q)}

@router.get("/api/v7/events")
def v7_events(user=Depends(get_current_user)):
    if user["role"] != "student":
        raise HTTPException(status_code=403, detail="Students only.")
    return database.get_learning_events(user["user_id"], limit=50)

@router.post("/api/v7/knowledge/build")
def v7_build_knowledge(payload: ConceptBuildRequest, user=Depends(require_teacher)):
    note = database.get_note(payload.note_id)
    if not note:
        raise HTTPException(status_code=404, detail="Note not found.")
    if not database.teacher_owns_note(user["user_id"], payload.note_id):
        raise HTTPException(status_code=403, detail="You can only map your own notes.")
    # Deterministic concept extraction: title + meaningful headings/phrases.
    import re
    candidates = [note["title"]]
    for line in note["content"].splitlines():
        clean = line.strip().lstrip("#*-•").strip()
        if 3 <= len(clean) <= 100 and (line.strip().startswith(("#", "-", "•")) or clean.endswith(":") or len(clean.split()) <= 8):
            candidates.append(clean.rstrip(":"))
    unique=[]
    for c in candidates:
        if c and c.lower() not in {x.lower() for x in unique}: unique.append(c)
    ids=[]
    for c in unique[:25]:
        ids.append(database.upsert_concept(note["id"], c, c))
    for a,b in zip(ids,ids[1:]):
        database.add_concept_edge(a,b,"related")
    return database.get_knowledge_graph(note["id"])

@router.get("/api/v7/knowledge")
def v7_knowledge(note_id: Optional[int]=None, user=Depends(get_current_user)):
    if note_id is not None and not database.get_note(note_id):
        raise HTTPException(status_code=404, detail="Note not found.")
    return database.get_knowledge_graph(note_id)

@router.get("/api/v7/notifications")
def v7_notifications(user=Depends(get_current_user)):
    return database.list_notifications(user["user_id"], limit=30)

@router.post("/api/v7/notifications/{notification_id}/read")
def v7_notification_read(notification_id: int, user=Depends(get_current_user)):
    if not database.mark_notification_read(user["user_id"], notification_id):
        raise HTTPException(status_code=404, detail="Notification not found.")
    return {"message":"Notification marked as read."}

@router.post("/api/v7/notifications")
def v7_create_notification(payload: NotificationCreateRequest, user=Depends(require_teacher)):
    # Teachers can notify only an existing student account.
    target = database.get_user(payload.user_id)
    if not target or target["role"] != "student":
        raise HTTPException(status_code=404, detail="Student not found.")
    notification_id = database.create_notification(payload.user_id, payload.title.strip(), payload.message.strip(), payload.kind.strip())
    return {"message":"Notification created", "notification_id":notification_id}
