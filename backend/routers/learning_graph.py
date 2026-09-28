"""Student Personal Learning Graph API."""
from fastapi import APIRouter, Depends, HTTPException
from deps import get_current_user
from services.learning_graph import build_graph
import database

router = APIRouter(prefix="/api/learning-graph", tags=["learning-graph"])


def student(user):
    if user.get("role") != "student":
        raise HTTPException(status_code=403, detail="Students only.")
    return user["user_id"]


@router.get("")
def graph(user=Depends(get_current_user)):
    uid = student(user)
    data = build_graph(uid)
    database.log_learning_event(uid, "learning_graph_viewed", "learning_graph")
    return data


@router.get("/topic/{note_id}")
def topic(note_id: int, user=Depends(get_current_user)):
    data = build_graph(student(user))
    found = next((n for n in data["nodes"] if n.get("note_id") == note_id), None)
    if not found:
        raise HTTPException(status_code=404, detail="Topic not found in your learning graph.")
    incoming = [e for e in data["edges"] if e["to"] == str(note_id)]
    outgoing = [e for e in data["edges"] if e["from"] == str(note_id)]
    return {"topic": found, "prerequisites": incoming, "next_concepts": outgoing, "recommendations": [r for r in data["recommendations"] if r.get("note_id") == note_id]}


@router.get("/recommendations")
def recommendations(user=Depends(get_current_user)):
    data = build_graph(student(user))
    return {"recommendations": data["recommendations"], "learning_loop": data["learning_loop"]}
