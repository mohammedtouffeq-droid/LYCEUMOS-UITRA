"""EduCore V8/V9 foundation services.
V8: personalized learning paths, daily study sessions, mastery actions.
V9: classroom enrollment, assignments, submissions and teacher feedback.
No external runtime dependency.
"""
from datetime import datetime, timezone, date


def build_learning_path(db, student_id, limit=12):
    """Create a deterministic path from mastery/revision/goals/recommendations."""
    recs = db.get_smart_learning_actions(student_id, limit=limit)
    return {
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "student_id": student_id,
        "steps": recs,
    }


def session_summary(db, student_id):
    return db.get_learning_session_summary(student_id)


def validate_assignment(title, instructions, due_date):
    if not title.strip() or len(title.strip()) > 180:
        return False, "Assignment title must be 1–180 characters."
    if len(instructions.strip()) > 20000:
        return False, "Assignment instructions are too long."
    try:
        due = date.fromisoformat(due_date)
    except ValueError:
        return False, "due_date must be YYYY-MM-DD."
    if due < date.today():
        return False, "due_date cannot be in the past."
    return True, ""
