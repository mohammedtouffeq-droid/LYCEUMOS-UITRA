"""
practice.py
-----------
Adaptive practice generation and spaced-repetition revision.
"""
from fastapi import APIRouter, HTTPException, Depends, UploadFile, File, Form
from schemas import PracticeGenerateRequest, SelfRateRequest
from deps import get_current_user
import database
import ai_quiz

router = APIRouter()

@router.post("/api/practice/generate")
def generate_practice(payload: PracticeGenerateRequest, user=Depends(get_current_user)):
    """
    Feature #7 — Adaptive Learning loop: detect weakness -> generate targeted
    questions at the right difficulty -> student retakes -> improvement gets
    tracked automatically next time they submit (via revision_schedule + analytics).
    """
    if user["role"] != "student":
        raise HTTPException(status_code=403, detail="Only students can request practice quizzes.")

    if payload.note_id:
        note = database.get_note(payload.note_id)
        if not note:
            raise HTTPException(status_code=404, detail="Note not found.")
        topic_info = {"note_id": note["id"], "topic": note["title"], "accuracy": None, "level": "average"}
    else:
        weakest = database.get_weakest_topic(user["user_id"])
        if not weakest:
            raise HTTPException(
                status_code=400,
                detail="No quiz history yet — take at least one quiz first so we know what to practice."
            )
        note = database.get_note(weakest["note_id"])
        topic_info = weakest

    # Map current mastery level to a practice difficulty: weak -> easy (build confidence),
    # average -> medium, strong -> hard (a challenge retest to keep the topic sharp).
    level_to_difficulty = {"weak": "easy", "average": "medium", "strong": "hard"}
    difficulty = level_to_difficulty.get(topic_info.get("level", "average"), "medium")

    questions = ai_quiz.generate_quiz_from_notes(note["content"], num_questions=5, difficulty=difficulty)
    if not questions:
        raise HTTPException(status_code=500, detail="Could not generate a practice quiz. Try again.")

    quiz_title = f"Practice: {note['title']} ({difficulty})"
    quiz_id = database.create_quiz(note["id"], quiz_title, questions, difficulty)

    return {
        "quiz_id": quiz_id, "topic": note["title"], "difficulty": difficulty,
        "reason": f"This topic is currently '{topic_info.get('level', 'average')}' for you.",
    }
@router.get("/api/revision/today")
def revision_today(user=Depends(get_current_user)):
    if user["role"] != "student":
        raise HTTPException(status_code=403, detail="Only students have a revision schedule.")
    return database.get_due_revisions(user["user_id"])


@router.post("/api/revision/{note_id}/self-rate")
def revision_self_rate(note_id: int, payload: SelfRateRequest, user=Depends(get_current_user)):
    if user["role"] != "student":
        raise HTTPException(status_code=403, detail="Only students have a revision schedule.")
    if payload.rating not in ("easy", "medium", "hard"):
        raise HTTPException(status_code=400, detail="Rating must be easy, medium, or hard.")
    return database.self_rate_revision(user["user_id"], note_id, payload.rating)
