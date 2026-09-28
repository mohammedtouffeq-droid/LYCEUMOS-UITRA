"""
study_tools.py
---------------
Batch 1 — 10 zero-cost study features. Nothing in this file calls an AI
provider or any paid external API; everything is plain database reads/writes.
"""
from typing import Optional

from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel, Field

from deps import get_current_user
import database

router = APIRouter(prefix="/api/study", tags=["study-tools"])


# ---------------- 1. Flashcards (spaced repetition) ----------------

class FlashcardIn(BaseModel):
    subject: str = Field(min_length=1, max_length=80)
    front: str = Field(min_length=1, max_length=1000)
    back: str = Field(min_length=1, max_length=1000)

class FlashcardReview(BaseModel):
    quality: int = Field(ge=0, le=5)

@router.post("/flashcards")
def create_flashcard(payload: FlashcardIn, user=Depends(get_current_user)):
    return database.create_flashcard(user["user_id"], payload.subject, payload.front, payload.back)

@router.get("/flashcards")
def list_flashcards(subject: Optional[str] = None, due_only: bool = False, user=Depends(get_current_user)):
    return {"cards": database.list_flashcards(user["user_id"], subject, due_only)}

@router.post("/flashcards/{card_id}/review")
def review_flashcard(card_id: int, payload: FlashcardReview, user=Depends(get_current_user)):
    result = database.review_flashcard(user["user_id"], card_id, payload.quality)
    if not result:
        raise HTTPException(status_code=404, detail="Flashcard not found.")
    return result

@router.delete("/flashcards/{card_id}")
def delete_flashcard(card_id: int, user=Depends(get_current_user)):
    database.delete_flashcard(user["user_id"], card_id)
    return {"message": "Deleted."}


# ---------------- 2. Pomodoro session log ----------------
# Start/finish already exist at /api/advanced/pomodoro — this adds the list/log view.

@router.get("/pomodoro/log")
def pomodoro_log(user=Depends(get_current_user)):
    return {"sessions": database.list_pomodoro_sessions(user["user_id"])}


# ---------------- 3. Typed notes organizer (search + tags) ----------------

class TagIn(BaseModel):
    tag: str = Field(min_length=1, max_length=40)

@router.get("/notes/search")
def search_notes(q: str = "", user=Depends(get_current_user)):
    if user["role"] != "student":
        raise HTTPException(status_code=403, detail="Only students have a personal notes organizer here.")
    return {"notes": database.search_notes_by_tag_or_text(user["user_id"], q)}

@router.post("/notes/{note_id}/tags")
def add_note_tag(note_id: int, payload: TagIn, user=Depends(get_current_user)):
    database.tag_note(user["user_id"], note_id, payload.tag)
    return {"message": "Tagged."}

@router.delete("/notes/{note_id}/tags/{tag}")
def remove_note_tag(note_id: int, tag: str, user=Depends(get_current_user)):
    database.untag_note(user["user_id"], note_id, tag)
    return {"message": "Untagged."}


# ---------------- 4. Formula sheet builder ----------------

class FormulaIn(BaseModel):
    subject: str = Field(min_length=1, max_length=80)
    formula: str = Field(min_length=1, max_length=500)
    description: Optional[str] = Field(default=None, max_length=1000)

@router.post("/formulas")
def add_formula(payload: FormulaIn, user=Depends(get_current_user)):
    return database.add_formula(user["user_id"], payload.subject, payload.formula, payload.description)

@router.get("/formulas")
def list_formulas(subject: Optional[str] = None, q: Optional[str] = None, user=Depends(get_current_user)):
    return {"formulas": database.list_formulas(user["user_id"], subject, q)}

@router.delete("/formulas/{formula_id}")
def delete_formula(formula_id: int, user=Depends(get_current_user)):
    database.delete_formula(user["user_id"], formula_id)
    return {"message": "Deleted."}


# ---------------- 5. Topic checklist (1-5 self-rated confidence) ----------------

class ConfidenceIn(BaseModel):
    subject: str = Field(min_length=1, max_length=80)
    topic: str = Field(min_length=1, max_length=120)
    confidence: int = Field(ge=1, le=5)

@router.put("/checklist")
def set_topic_confidence(payload: ConfidenceIn, user=Depends(get_current_user)):
    return database.set_topic_confidence(user["user_id"], payload.subject, payload.topic, payload.confidence)

@router.get("/checklist")
def list_checklist(subject: Optional[str] = None, user=Depends(get_current_user)):
    return {"items": database.list_topic_checklist(user["user_id"], subject)}


# ---------------- 6. Chapter-wise progress tracker ----------------

class ChapterStatusIn(BaseModel):
    subject: str = Field(min_length=1, max_length=80)
    chapter: str = Field(min_length=1, max_length=120)
    status: str = Field(pattern=r"^(not_started|in_progress|done)$")

@router.put("/chapters")
def set_chapter_status(payload: ChapterStatusIn, user=Depends(get_current_user)):
    return database.set_chapter_status(user["user_id"], payload.subject, payload.chapter, payload.status)

@router.get("/chapters")
def list_chapters(subject: Optional[str] = None, user=Depends(get_current_user)):
    return database.list_chapter_progress(user["user_id"], subject)


# ---------------- 7. Previous-year-question bank ----------------

class PYQIn(BaseModel):
    subject: str = Field(min_length=1, max_length=80)
    topic: str = Field(min_length=1, max_length=120)
    question_text: str = Field(min_length=1, max_length=4000)
    answer_text: Optional[str] = Field(default=None, max_length=4000)
    year: Optional[int] = Field(default=None, ge=1990, le=2100)

@router.post("/pyq")
def add_pyq(payload: PYQIn, user=Depends(get_current_user)):
    if user["role"] not in ("teacher", "institution_admin"):
        raise HTTPException(status_code=403, detail="Only teachers can add to the shared question bank.")
    return database.add_pyq(user["user_id"], payload.subject, payload.topic, payload.question_text, payload.answer_text, payload.year)

@router.get("/pyq")
def search_pyq(q: str = "", subject: Optional[str] = None, topic: Optional[str] = None, user=Depends(get_current_user)):
    return {"results": database.search_pyq(q, subject, topic)}


# ---------------- 8 & 9. Custom quiz builder + timed mock tests ----------------

class QuizQuestionIn(BaseModel):
    question_text: str = Field(min_length=1, max_length=2000)
    options: list[str] = Field(min_length=2, max_length=8)
    correct_index: int = Field(ge=0)

class CustomQuizIn(BaseModel):
    title: str = Field(min_length=1, max_length=160)
    subject: Optional[str] = Field(default=None, max_length=80)
    time_limit_minutes: Optional[int] = Field(default=None, ge=1, le=240)
    questions: list[QuizQuestionIn] = Field(min_length=1, max_length=100)

class QuizSubmitIn(BaseModel):
    answers: list[Optional[int]]

@router.post("/quizzes")
def create_quiz(payload: CustomQuizIn, user=Depends(get_current_user)):
    for q in payload.questions:
        if q.correct_index >= len(q.options):
            raise HTTPException(status_code=400, detail=f"correct_index out of range for question: {q.question_text[:40]}")
    return database.create_custom_quiz(
        user["user_id"], payload.title, payload.subject, payload.time_limit_minutes,
        [q.model_dump() for q in payload.questions],
    )

@router.get("/quizzes")
def list_quizzes(subject: Optional[str] = None, mine: bool = False, user=Depends(get_current_user)):
    return {"quizzes": database.list_custom_quizzes(subject, user["user_id"] if mine else None)}

@router.get("/quizzes/{quiz_id}")
def get_quiz(quiz_id: int, user=Depends(get_current_user)):
    quiz = database.get_custom_quiz(quiz_id, include_answers=False)
    if not quiz:
        raise HTTPException(status_code=404, detail="Quiz not found.")
    return quiz

@router.post("/quizzes/{quiz_id}/attempts")
def start_attempt(quiz_id: int, user=Depends(get_current_user)):
    quiz = database.get_custom_quiz(quiz_id)
    if not quiz:
        raise HTTPException(status_code=404, detail="Quiz not found.")
    return database.start_custom_quiz_attempt(quiz_id, user["user_id"])

@router.post("/attempts/{attempt_id}/submit")
def submit_attempt(attempt_id: int, payload: QuizSubmitIn, user=Depends(get_current_user)):
    result = database.submit_custom_quiz_attempt(attempt_id, user["user_id"], payload.answers)
    if not result:
        raise HTTPException(status_code=404, detail="Attempt not found.")
    return result


# ---------------- 10. Mistake notebook ----------------
# Auto-fills from wrong answers in custom quiz attempts (see submit_attempt
# above); this section covers manual add + browsing + marking as learned.

class MistakeIn(BaseModel):
    question_text: str = Field(min_length=1, max_length=2000)
    your_answer: Optional[str] = Field(default=None, max_length=1000)
    correct_answer: Optional[str] = Field(default=None, max_length=1000)
    subject: Optional[str] = Field(default=None, max_length=80)

@router.get("/mistakes")
def list_mistakes(subject: Optional[str] = None, resolved: Optional[bool] = None, user=Depends(get_current_user)):
    return {"mistakes": database.list_mistakes(user["user_id"], subject, resolved)}

@router.post("/mistakes")
def add_mistake(payload: MistakeIn, user=Depends(get_current_user)):
    return database.add_mistake(
        user["user_id"], payload.question_text, payload.your_answer,
        payload.correct_answer, payload.subject, source="manual",
    )

@router.post("/mistakes/{mistake_id}/resolve")
def resolve_mistake(mistake_id: int, user=Depends(get_current_user)):
    database.resolve_mistake(user["user_id"], mistake_id, True)
    return {"message": "Marked as learned."}
