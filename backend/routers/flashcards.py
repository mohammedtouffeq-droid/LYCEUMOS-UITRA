"""
flashcards.py
-------------
AI-generated flashcards for a note.
"""
from fastapi import APIRouter, HTTPException, Depends, UploadFile, File, Form
from schemas import FlashcardGenerateRequest
from deps import get_current_user, require_teacher
import ai_flashcards
import database

router = APIRouter()

@router.post("/api/notes/{note_id}/flashcards/generate")
def generate_flashcards(note_id: int, payload: FlashcardGenerateRequest, user=Depends(require_teacher)):
    note = database.get_note(note_id)
    if not note:
        raise HTTPException(status_code=404, detail="Note not found.")
    if not database.teacher_owns_note(user["user_id"], note_id):
        raise HTTPException(status_code=403, detail="You can only generate flashcards for your own notes.")
    cards = ai_flashcards.generate_flashcards_from_notes(note["content"], payload.num_cards)
    if not cards:
        raise HTTPException(status_code=500, detail="Could not generate flashcards. Try again.")
    database.create_flashcards(note_id, cards)
    return {"message": "Flashcards generated", "count": len(cards)}


@router.get("/api/notes/{note_id}/flashcards")
def get_flashcards(note_id: int, user=Depends(get_current_user)):
    return database.list_flashcards(note_id)
