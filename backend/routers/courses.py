"""
courses.py
----------
Courses and notes — teachers create, everyone reads.
"""
from fastapi import APIRouter, HTTPException, Depends, UploadFile, File, Form
from schemas import CourseCreate, NoteCreate
from deps import get_current_user, require_teacher
import database

router = APIRouter()

@router.post("/api/courses")
def create_course(payload: CourseCreate, user=Depends(require_teacher)):
    course_id = database.create_course(user["user_id"], payload.title.strip(), payload.subject.strip())
    return {"message": "Course created", "course_id": course_id}


@router.get("/api/courses")
def get_courses(user=Depends(get_current_user)):
    return database.list_courses()


# ---------------- Notes ----------------

@router.post("/api/notes")
def add_note(payload: NoteCreate, user=Depends(require_teacher)):
    course = database.get_course(payload.course_id)
    if not course:
        raise HTTPException(status_code=404, detail="Course not found.")
    if not database.teacher_owns_course(user["user_id"], payload.course_id):
        raise HTTPException(status_code=403, detail="You can only modify your own courses.")
    note_id = database.add_note(payload.course_id, payload.title.strip(), payload.content.strip())
    return {"message": "Note added", "note_id": note_id}


@router.get("/api/courses/{course_id}/notes")
def get_notes(course_id: int, user=Depends(get_current_user)):
    return database.list_notes(course_id)
