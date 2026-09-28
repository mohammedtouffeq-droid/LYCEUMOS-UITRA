"""
quiz.py
-------
AI quiz generation, taking a quiz, attempt history, analytics.
"""
from fastapi import APIRouter, HTTPException, Depends, UploadFile, File, Form
from schemas import QuizGenerateRequest, QuizSubmitRequest
from deps import get_current_user, require_teacher
import ai_quiz
import database

router = APIRouter()

@router.post("/api/quiz/generate")
def generate_quiz(payload: QuizGenerateRequest, user=Depends(require_teacher)):
    note = database.get_note(payload.note_id)
    if not note:
        raise HTTPException(status_code=404, detail="Note not found.")
    if not database.teacher_owns_note(user["user_id"], payload.note_id):
        raise HTTPException(status_code=403, detail="You can only generate quizzes for your own notes.")
    if payload.difficulty not in ("easy", "medium", "hard"):
        raise HTTPException(status_code=400, detail="Difficulty must be easy, medium, or hard.")

    questions = ai_quiz.generate_quiz_from_notes(note["content"], payload.num_questions, payload.difficulty)
    if not questions:
        raise HTTPException(status_code=500, detail="Could not generate quiz. Try again.")

    quiz_id = database.create_quiz(payload.note_id, payload.title.strip(), questions, payload.difficulty)
    return {"message": "Quiz generated", "quiz_id": quiz_id, "question_count": len(questions)}


@router.get("/api/notes/{note_id}/quizzes")
def get_quizzes_for_note(note_id: int, user=Depends(get_current_user)):
    return database.list_quizzes_for_note(note_id)
@router.get("/api/quiz/{quiz_id}")
def get_quiz(quiz_id: int, user=Depends(get_current_user)):
    """Student ke liye — sahi jawab nahi dikhta, sirf questions + options."""
    quiz = database.get_quiz_with_questions(quiz_id, include_answers=False)
    if not quiz:
        raise HTTPException(status_code=404, detail="Quiz not found.")
    return quiz


@router.post("/api/quiz/{quiz_id}/submit")
def submit_quiz(quiz_id: int, payload: QuizSubmitRequest, user=Depends(get_current_user)):
    if user["role"] != "student":
        raise HTTPException(status_code=403, detail="Only students can submit quizzes.")

    quiz = database.get_quiz_with_questions(quiz_id, include_answers=True)
    if not quiz:
        raise HTTPException(status_code=404, detail="Quiz not found.")

    note = database.get_note(quiz["note_id"])  # [V2] needed to tag results by topic for analytics

    score = 0
    results = []
    per_question_results = []
    for q in quiz["questions"]:
        chosen = payload.answers.get(str(q["id"]))
        correct = q["correct_option"]
        is_correct = (chosen == correct)
        if is_correct:
            score += 1
        results.append({
            "question_id": q["id"],
            "question_text": q["question_text"],
            "chosen": chosen,
            "correct_option": correct,
            "is_correct": is_correct,
            "explanation": q["explanation"],
        })
        per_question_results.append({
            "question_id": q["id"],
            "note_id": note["id"] if note else quiz["note_id"],
            "is_correct": is_correct,
        })
        database.record_learning_answer(
            user["user_id"],
            note["title"] if note else f"Quiz {quiz_id}",
            is_correct,
            payload.time_spent_seconds.get(str(q["id"]), 0),
            note["id"] if note else quiz["note_id"],
            q["id"],
            "quiz",
        )

    total = len(quiz["questions"])
    database.save_attempt(user["user_id"], quiz_id, score, total, per_question_results)
    database.log_learning_event(user["user_id"], "quiz_completed", "quiz", quiz_id, str({"score":score,"total":total}))

    # [V3] Update the spaced-repetition schedule for this topic based on how they did.
    accuracy_pct = round(100 * score / total) if total else 0
    note_id_for_schedule = note["id"] if note else quiz["note_id"]
    revision_update = database.upsert_revision_schedule(user["user_id"], note_id_for_schedule, accuracy_pct)

    # [V4] Award XP / streak / badges for completing a quiz.
    gamification_update = database.award_quiz_xp(user["user_id"], score, total)

    return {
        "score": score, "total": total, "results": results,
        "revision": revision_update, "gamification": gamification_update,
    }
@router.get("/api/me/attempts")
def my_attempts(user=Depends(get_current_user)):
    if user["role"] != "student":
        raise HTTPException(status_code=403, detail="Only students have attempt history.")
    return database.get_student_attempts(user["user_id"])
@router.get("/api/me/analytics")
def my_analytics(user=Depends(get_current_user)):
    """Feature #6 — subject-wise and topic-wise strong/weak breakdown."""
    if user["role"] != "student":
        raise HTTPException(status_code=403, detail="Only students have analytics.")
    return database.get_topic_analytics(user["user_id"])
