"""
home.py
-------
Phase 3 — "Your Learning Universe" dashboard. One aggregated call that
powers the home page, built entirely from existing analytics functions in
database.py (get_gamification, get_mastery_map, get_smart_study_plan,
get_due_revisions, list_study_goals, list_student_exams, list_study_rooms,
list_recent_notes_for_student, list_projects_for_student, list_notifications).
No new tables — this is a read-only aggregation layer.
"""
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from deps import get_current_user
import database

router = APIRouter(prefix="/api/home", tags=["home"])


class UpdateTaskStatusIn(BaseModel):
    status: str = Field(description="NOT_STARTED, IN_PROGRESS, COMPLETED, SKIPPED, RESCHEDULED, OVERDUE, BLOCKED")
    failure_reason: str | None = None


@router.get("/summary")
def summary(user=Depends(get_current_user)):
    uid = user["user_id"]
    account = database.get_user_auth(uid) or {}
    profile = database.get_profile(uid)

    gami = database.get_gamification(uid)
    mastery_map = database.get_mastery_map(uid)
    plan = database.get_smart_study_plan(uid)
    revisions = database.get_due_revisions(uid)

    avg_mastery = round(sum(m["mastery"] for m in mastery_map) / len(mastery_map)) if mastery_map else 0
    weak_subjects = [m for m in mastery_map if m["mastery"] < 75][:6]

    # Authoritative next action from deterministic loop state engine
    loop_state = None
    try:
        from domains.learning.vertical_slice import get_learner_loop_state
        loop_state = get_learner_loop_state(uid)
    except Exception:
        loop_state = None

    next_action = loop_state.get("next_action") if loop_state else None

    # Persistent active lesson session
    active_session = None
    try:
        active_session = database.get_active_lesson_session(uid)
    except Exception:
        active_session = None

    # Persistent Today's Learning Plan
    today_plan = None
    try:
        today_plan = database.get_or_create_today_plan(uid)
    except Exception:
        today_plan = None

    continue_learning = [
        {
            "type": t.get("type"),
            "title": t.get("title"),
            "reason": t.get("reason"),
            "note_id": t.get("note_id"),
        }
        for t in plan.get("tasks", [])
    ]

    # If an active unfinished lesson session exists, prioritize it in continue_learning
    if active_session and active_session.get("status") == "in_progress":
        continue_learning.insert(0, {
            "type": "active_lesson_session",
            "title": f"Resume: {active_session.get('topic_title')}",
            "reason": f"Step {active_session.get('current_step')} of {active_session.get('total_steps')} ({active_session.get('progress_percent')}%)",
            "pack_id": active_session.get("pack_id"),
            "topic_slug": active_session.get("topic_slug"),
            "current_step": active_session.get("current_step"),
            "total_steps": active_session.get("total_steps"),
            "progress_percent": active_session.get("progress_percent"),
        })

    goals = [
        {"id": g["id"], "title": g["title"], "target_date": g["target_date"]}
        for g in database.list_study_goals(uid)
        if g.get("status", "active") == "active"
    ][:6]

    exams = [
        {"id": e["id"], "title": e["title"], "duration_minutes": e["duration_minutes"]}
        for e in database.list_student_exams(uid)
    ][:6]

    rooms = [
        {"id": r["id"], "title": r["title"], "topic": r["topic"], "member_count": r.get("member_count") or 0}
        for r in database.list_study_rooms(uid, limit=6)
    ]

    notes = database.list_recent_notes_for_student(uid, limit=6)

    projects = [
        {"id": p["id"], "title": p["title"], "due_date": p.get("due_date")}
        for p in database.list_projects_for_student(uid)
    ][:6]

    notifications = [
        {
            "id": n["id"],
            "title": n["title"],
            "message": n["message"],
            "kind": n.get("kind", "info"),
            "read_at": n.get("read_at"),
            "created_at": n.get("created_at"),
        }
        for n in database.list_notifications(uid, limit=6)
    ]

    recent_events = []
    try:
        recent_events = database.get_learning_events(uid, limit=6)
    except Exception:
        recent_events = []

    return {
        "user": {"username": uid, "name": account.get("name")},
        "profile": profile,
        "stats": {
            "streak": gami.get("current_streak", 0),
            "xp": gami.get("total_xp", 0),
            "mastery": avg_mastery,
            "revision_due": len(revisions.get("due_today", [])),
        },
        "next_action": next_action,
        "active_lesson_session": active_session,
        "today_plan": today_plan,
        "continue_learning": continue_learning,
        "weak_subjects": weak_subjects,
        "goals": goals,
        "upcoming_exams": exams,
        "study_groups": rooms,
        "recent_notes": notes,
        "projects": projects,
        "recommendations": [],
        "notifications": notifications,
        "recent_events": recent_events,
    }


@router.get("/today-plan")
def get_today_plan(date: str | None = None, user=Depends(get_current_user)):
    """Returns today's persistent learning plan with real task lifecycle."""
    return database.get_or_create_today_plan(user["user_id"], user_date=date)


@router.post("/today-plan/tasks/{task_id}/status")
def update_today_task_status_endpoint(task_id: str, payload: UpdateTaskStatusIn, user=Depends(get_current_user)):
    """Updates the lifecycle state of a specific task in today's learning plan."""
    try:
        return database.update_today_task_status(user["user_id"], task_id, payload.status, payload.failure_reason)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))

