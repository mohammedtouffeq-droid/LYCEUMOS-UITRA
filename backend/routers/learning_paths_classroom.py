"""
v8_v9.py
--------
[V8] Learning paths + study sessions. [V9] Enrollment + assignments.
"""
from fastapi import APIRouter, HTTPException, Depends, UploadFile, File, Form
from schemas import PathCreateRequest, SessionStartRequest, SessionEndRequest, AssignmentCreateRequest, AssignmentSubmitRequest, AssignmentGradeRequest
from deps import get_current_user, require_teacher
from services import learning_paths as v8_v9_intelligence
import database

router = APIRouter()

@router.post("/api/v8/learning-paths/generate")
def v8_generate_path(payload: PathCreateRequest, user=Depends(get_current_user)):
    if user["role"] != "student":
        raise HTTPException(status_code=403, detail="Students only.")
    steps = database.get_smart_learning_actions(user["user_id"], limit=12)
    path_id = database.create_learning_path(user["user_id"], payload.title.strip(), steps)
    database.log_learning_event(user["user_id"], "learning_path_created", "learning_path", path_id)
    return {"path_id": path_id, "title": payload.title.strip(), "steps": steps}

@router.get("/api/v8/learning-paths")
def v8_list_paths(user=Depends(get_current_user)):
    if user["role"] != "student":
        raise HTTPException(status_code=403, detail="Students only.")
    return database.list_learning_paths(user["user_id"])

@router.post("/api/v8/learning-paths/{path_id}/steps/{step_id}/complete")
def v8_complete_step(path_id: int, step_id: int, user=Depends(get_current_user)):
    if user["role"] != "student":
        raise HTTPException(status_code=403, detail="Students only.")
    if not database.complete_path_step(user["user_id"], path_id, step_id):
        raise HTTPException(status_code=404, detail="Learning path step not found.")
    database.log_learning_event(user["user_id"], "learning_path_step_completed", "path_step", step_id)
    return {"message": "Learning step completed."}

@router.get("/api/v8/learning-path")
def v8_learning_path(user=Depends(get_current_user)):
    if user["role"] != "student":
        raise HTTPException(status_code=403, detail="Students only.")
    return v8_v9_intelligence.build_learning_path(database, user["user_id"])

@router.post("/api/v8/study-sessions/start")
def v8_start_session(payload: SessionStartRequest, user=Depends(get_current_user)):
    if user["role"] != "student":
        raise HTTPException(status_code=403, detail="Students only.")
    session_id = database.start_classroom_learning_session(user["user_id"], payload.planned_minutes)
    return {"session_id": session_id, "planned_minutes": payload.planned_minutes}

@router.post("/api/v8/study-sessions/{session_id}/end")
def v8_end_session(session_id: int, payload: SessionEndRequest, user=Depends(get_current_user)):
    if user["role"] != "student":
        raise HTTPException(status_code=403, detail="Students only.")
    if not database.end_learning_session(user["user_id"], session_id, payload.actual_minutes, payload.focus_score):
        raise HTTPException(status_code=404, detail="Study session not found.")
    database.log_learning_event(user["user_id"], "study_session_completed", "study_session", session_id)
    return database.get_learning_session_summary(user["user_id"])

@router.get("/api/v8/study-sessions/summary")
def v8_session_summary(user=Depends(get_current_user)):
    if user["role"] != "student":
        raise HTTPException(status_code=403, detail="Students only.")
    return v8_v9_intelligence.session_summary(database, user["user_id"])
@router.post("/api/v9/courses/{course_id}/enroll")
def v9_enroll(course_id: int, user=Depends(get_current_user)):
    if user["role"] != "student":
        raise HTTPException(status_code=403, detail="Students only.")
    if not database.get_course(course_id):
        raise HTTPException(status_code=404, detail="Course not found.")
    enrollment_id = database.enroll_student(course_id, user["user_id"])
    database.log_learning_event(user["user_id"], "course_enrolled", "course", course_id)
    return {"message": "Enrolled", "enrollment_id": enrollment_id}

@router.get("/api/v9/courses/{course_id}/students")
def v9_course_students(course_id: int, user=Depends(require_teacher)):
    rows = database.list_course_enrollments(course_id, user["user_id"])
    if rows is None:
        raise HTTPException(status_code=403, detail="You can only view your own course roster.")
    return rows

@router.post("/api/v9/courses/{course_id}/assignments")
def v9_create_assignment(course_id: int, payload: AssignmentCreateRequest, user=Depends(require_teacher)):
    if not database.teacher_owns_course(user["user_id"], course_id):
        raise HTTPException(status_code=403, detail="You can only create assignments in your own courses.")
    ok, error = v8_v9_intelligence.validate_assignment(payload.title, payload.instructions, payload.due_date)
    if not ok:
        raise HTTPException(status_code=400, detail=error)
    assignment_id = database.create_assignment(course_id, user["user_id"], payload.title.strip(), payload.instructions.strip(), payload.due_date)
    return {"message": "Assignment created", "assignment_id": assignment_id}

@router.get("/api/v9/courses/{course_id}/assignments")
def v9_list_assignments(course_id: int, user=Depends(get_current_user)):
    course = database.get_course(course_id)
    if not course:
        raise HTTPException(status_code=404, detail="Course not found.")
    if user["role"] == "student" and not database.is_enrolled(course_id, user["user_id"]):
        raise HTTPException(status_code=403, detail="Enroll in this course first.")
    if user["role"] == "teacher" and course["teacher_id"] != user["user_id"]:
        raise HTTPException(status_code=403, detail="You can only view your own course assignments.")
    return database.list_assignments(course_id)

@router.post("/api/v9/assignments/{assignment_id}/submit")
def v9_submit_assignment(assignment_id: int, payload: AssignmentSubmitRequest, user=Depends(get_current_user)):
    if user["role"] != "student":
        raise HTTPException(status_code=403, detail="Students only.")
    assignment = database.get_assignment(assignment_id)
    if not assignment:
        raise HTTPException(status_code=404, detail="Assignment not found.")
    if not database.is_enrolled(assignment["course_id"], user["user_id"]):
        raise HTTPException(status_code=403, detail="Enroll in the course first.")
    submission_id = database.submit_assignment(assignment_id, user["user_id"], payload.content.strip())
    database.log_learning_event(user["user_id"], "assignment_submitted", "assignment", assignment_id)
    return {"message": "Assignment submitted", "submission_id": submission_id}

@router.get("/api/v9/my-submissions")
def v9_my_submissions(user=Depends(get_current_user)):
    if user["role"] != "student":
        raise HTTPException(status_code=403, detail="Students only.")
    return database.list_my_submissions(user["user_id"])

@router.post("/api/v9/assignments/{assignment_id}/submissions/{submission_id}/grade")
def v9_grade_assignment(assignment_id: int, submission_id: int, payload: AssignmentGradeRequest, user=Depends(require_teacher)):
    if not database.grade_assignment(assignment_id, submission_id, user["user_id"], payload.score, payload.feedback.strip()):
        raise HTTPException(status_code=404, detail="Submission not found or not owned by this teacher.")
    return {"message": "Submission graded", "score": payload.score}

@router.get("/api/v9/courses/{course_id}/assignment-dashboard")
def v9_assignment_dashboard(course_id: int, user=Depends(require_teacher)):
    data = database.teacher_assignment_dashboard(user["user_id"], course_id)
    if data is None:
        raise HTTPException(status_code=403, detail="You can only view your own course dashboard.")
    return data
