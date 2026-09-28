import os
os.environ.setdefault('JWT_SECRET', 'test-secret-' + 'x' * 40)
import pytest
from fastapi.testclient import TestClient
from main import app
import database
from deps import get_current_user
from domains.learning.vertical_slice import get_learner_loop_state

TEST_USER_ID = "home-spec-test-student"
STUDENT = {"user_id": TEST_USER_ID, "role": "student"}

@pytest.fixture(autouse=True)
def setup_teardown():
    database.init_db()
    # Clean up test user state if any
    database.delete_product_state(TEST_USER_ID)
    app.dependency_overrides.clear()
    yield
    app.dependency_overrides.clear()

def client():
    app.dependency_overrides[get_current_user] = lambda: STUDENT
    return TestClient(app)

def test_home_summary_notifications_and_recent_events():
    # Seed a notification for the test student
    with database.engine.begin() as conn:
        conn.execute(database.notifications.insert().values(
            user_id=TEST_USER_ID,
            title="Assignment Due",
            message="Math assignment due tomorrow",
            kind="warning",
            created_at="2026-09-25T10:00:00Z"
        ))
    
    # Seed a learning event for the test student
    database.log_learning_event(TEST_USER_ID, "lesson_completed", entity_type="topic", entity_id="algebra", metadata_json='{"topic": "Algebra"}')

    with client() as c:
        res = c.get("/api/home/summary")
        assert res.status_code == 200
        data = res.json()

        # Check notifications projection
        assert "notifications" in data
        notifs = data["notifications"]
        assert len(notifs) >= 1
        notif = [n for n in notifs if n["title"] == "Assignment Due"][0]
        assert "kind" in notif
        assert notif["kind"] == "warning"
        assert "read_at" in notif
        assert "created_at" in notif
        assert notif["created_at"] == "2026-09-25T10:00:00Z"

        # Check recent_events presence
        assert "recent_events" in data
        assert isinstance(data["recent_events"], list)
        assert len(data["recent_events"]) >= 1
        event = [e for e in data["recent_events"] if e.get("entity_id") == "algebra"][0]
        assert event["event_type"] == "lesson_completed"

        # Check next_action matches get_learner_loop_state
        assert "next_action" in data
        expected_loop = get_learner_loop_state(TEST_USER_ID)
        assert data["next_action"] == expected_loop["next_action"]

def test_goal_store_cross_sync():
    # Insert a study goal
    goal_id = database.create_study_goal(TEST_USER_ID, "Master Quadratic Equations", target_date="2026-10-01")
    
    # Also set product_feature_state for learning_goal
    database.set_product_state(TEST_USER_ID, "learning_goal", {
        "id": str(goal_id),
        "title": "Master Quadratic Equations",
        "status": "active"
    })

    # Complete the goal
    success = database.complete_study_goal(TEST_USER_ID, goal_id)
    assert success is True

    # Verify study_goals row is completed
    goals = database.list_study_goals(TEST_USER_ID)
    goal = [g for g in goals if g["id"] == goal_id][0]
    assert goal["status"] == "completed"

    # Verify product_feature_state is synced to completed
    pstate = database.get_product_state(TEST_USER_ID, "learning_goal", {})
    assert pstate.get("status") == "completed"

    # Verify loop state reflects completed goal status
    loop = get_learner_loop_state(TEST_USER_ID)
    assert loop["goal"]["status"] == "completed"

def test_home_summary_unauthenticated():
    with TestClient(app) as c:
        res = c.get("/api/home/summary")
        assert res.status_code == 401
        res = c.get("/api/home/today-plan")
        assert res.status_code == 401
        res = c.get("/api/os/lesson/session")
        assert res.status_code == 401

def test_loop_state_returns_next_action():
    with client() as c:
        res = c.get("/api/os/loop/state")
        assert res.status_code == 200
        data = res.json()
        assert "next_action" in data
        assert "type" in data["next_action"]
        assert "title" in data["next_action"]
        assert "action_cta" in data["next_action"]

def test_next_action_new_student():
    new_uid = "fresh-new-student-no-data"
    database.delete_product_state(new_uid)
    loop = get_learner_loop_state(new_uid)
    assert loop["next_action"]["type"] == "start_lesson"
    assert loop["next_action"]["action_cta"] == "Open Lesson"

def test_next_action_completed_student():
    done_uid = "all-done-student"
    database.delete_product_state(done_uid)
    from curriculum_engine import get_pack
    from domains.learning.vertical_slice import _slugify
    pack = get_pack("in-cbse-10")
    all_slugs = []
    for s in pack.get("subjects", []):
        for u in s.get("units", []):
            for t in u.get("topics", []):
                all_slugs.append(_slugify(t))
    database.set_product_state(done_uid, "completed_topics", {"topics": all_slugs})
    loop = get_learner_loop_state(done_uid)
    assert loop["next_action"]["type"] == "curriculum_mastered"
    assert loop["next_action"]["action_cta"] == "Explore New Goals"

def test_next_action_gap_beats_review(monkeypatch):
    gap_uid = "gap-student"
    database.delete_product_state(gap_uid)
    # Mock build_graph to return a blocking gap with attempts > 0 and mastery < 55
    from domains.learning import vertical_slice
    monkeypatch.setattr(vertical_slice, "build_graph", lambda uid: {
        "nodes": [],
        "gaps": [{"topic": "Linear Equations", "attempts": 2, "mastery": 40}],
        "weak_topics": [],
        "mastered_topics": []
    })
    # Mock database.get_due_revisions to return due revisions
    monkeypatch.setattr(database, "get_due_revisions", lambda uid: {
        "due_today": [{"topic": "Real Numbers", "note_id": 1}]
    })
    loop = get_learner_loop_state(gap_uid)
    assert loop["next_action"]["type"] == "repair_prerequisite"
    assert loop["next_action"]["topic"] == "Linear Equations"

def test_next_action_review_beats_weakness(monkeypatch):
    rev_uid = "review-student"
    database.delete_product_state(rev_uid)
    # Mock build_graph with no gaps, but a weak topic
    from domains.learning import vertical_slice
    monkeypatch.setattr(vertical_slice, "build_graph", lambda uid: {
        "nodes": [],
        "gaps": [],
        "weak_topics": [{"topic": "Triangles", "attempts": 3, "mastery": 58}],
        "mastered_topics": []
    })
    # Mock database.get_due_revisions to return due revisions
    monkeypatch.setattr(database, "get_due_revisions", lambda uid: {
        "due_today": [{"topic": "Scheduled Recall Topic", "note_id": 2}]
    })
    loop = get_learner_loop_state(rev_uid)
    assert loop["next_action"]["type"] == "review_due"
    assert loop["next_action"]["topic"] == "Scheduled Recall Topic"


def test_active_lesson_session_persistence_and_home_projection():
    student_id = TEST_USER_ID
    # Save an in-progress lesson session at step 2 of 4
    database.save_active_lesson_session(
        student_id=student_id,
        pack_id="in-cbse-10",
        topic_slug="linear-equations",
        topic_title="Linear Equations in Two Variables",
        current_step=2,
        total_steps=4,
        status="in_progress"
    )

    with client() as c:
        # Check /api/os/lesson/session
        res = c.get("/api/os/lesson/session")
        assert res.status_code == 200
        session = res.json()
        assert session["topic_slug"] == "linear-equations"
        assert session["current_step"] == 2
        assert session["total_steps"] == 4
        assert session["progress_percent"] == 50
        assert session["status"] == "in_progress"

        # Check /api/home/summary includes active_lesson_session and prepends to continue_learning
        sum_res = c.get("/api/home/summary")
        assert sum_res.status_code == 200
        summary_data = sum_res.json()
        assert "active_lesson_session" in summary_data
        assert summary_data["active_lesson_session"]["topic_slug"] == "linear-equations"
        
        # Verify continue_learning has resume item first
        assert len(summary_data["continue_learning"]) >= 1
        first_item = summary_data["continue_learning"][0]
        assert first_item["type"] == "active_lesson_session"
        assert "Resume:" in first_item["title"]
        assert first_item["current_step"] == 2

    # Complete the lesson via vertical_slice
    from domains.learning.vertical_slice import complete_lesson_step
    complete_lesson_step(student_id, "in-cbse-10", "linear-equations")

    # Verify session is now completed and not falsely showing as unfinished
    updated_session = database.get_active_lesson_session(student_id)
    assert updated_session["status"] == "completed"
    assert updated_session["progress_percent"] == 100


def test_today_plan_full_lifecycle():
    student_id = TEST_USER_ID
    # Clean state
    database.delete_product_state(student_id, "today_plan")

    with client() as c:
        # 1. Fetch today's plan
        res = c.get("/api/home/today-plan")
        assert res.status_code == 200
        plan = res.json()
        assert "tasks" in plan
        assert len(plan["tasks"]) >= 1
        assert "summary" in plan
        initial_task = plan["tasks"][0]
        task_id = initial_task["id"]
        assert initial_task["status"] == "NOT_STARTED"

        # 2. Transition to IN_PROGRESS
        res = c.post(f"/api/home/today-plan/tasks/{task_id}/status", json={"status": "IN_PROGRESS"})
        assert res.status_code == 200
        plan_in_prog = res.json()
        updated_t = [t for t in plan_in_prog["tasks"] if t["id"] == task_id][0]
        assert updated_t["status"] == "IN_PROGRESS"
        assert plan_in_prog["summary"]["in_progress"] >= 1

        # 3. Transition to COMPLETED
        res = c.post(f"/api/home/today-plan/tasks/{task_id}/status", json={"status": "COMPLETED"})
        assert res.status_code == 200
        plan_completed = res.json()
        updated_t = [t for t in plan_completed["tasks"] if t["id"] == task_id][0]
        assert updated_t["status"] == "COMPLETED"
        assert updated_t["completed_at"] is not None
        assert plan_completed["summary"]["completed"] >= 1

        # Verify a learning event was logged for task completion
        events = database.get_learning_events(student_id, limit=5)
        task_events = [e for e in events if e.get("event_type") == "plan_task_completed"]
        assert len(task_events) >= 1

        # 4. Check /api/home/summary includes today_plan
        sum_res = c.get("/api/home/summary")
        assert sum_res.status_code == 200
        assert "today_plan" in sum_res.json()
        assert sum_res.json()["today_plan"]["summary"]["completed"] >= 1


def test_today_plan_day_rollover():
    student_id = "rollover-student"
    database.delete_product_state(student_id)

    yesterday_date = "2026-09-24"
    today_date = "2026-09-25"

    # Seed yesterday's plan with 1 completed and 1 unfinished task
    yesterday_plan = {
        "date": yesterday_date,
        "tasks": [
            {
                "id": "task-yesterday-done",
                "type": "lesson",
                "title": "Yesterday Done Lesson",
                "status": "COMPLETED",
                "priority": 70,
                "target_route": "/learning-os",
            },
            {
                "id": "task-yesterday-unfinished",
                "type": "practice",
                "title": "Yesterday Unfinished Practice",
                "status": "NOT_STARTED",
                "priority": 80,
                "target_route": "/practice",
            }
        ],
        "summary": {"total": 2, "completed": 1, "remaining": 1, "percent": 50}
    }
    database.set_product_state(student_id, "today_plan", yesterday_plan)

    # Roll over to today
    today_plan = database.get_or_create_today_plan(student_id, user_date=today_date)
    assert today_plan["date"] == today_date

    # Yesterday's completed task must NOT appear as completed today
    done_ids = [t["id"] for t in today_plan["tasks"] if t["status"] == "COMPLETED"]
    assert "task-yesterday-done" not in done_ids

    # Yesterday's unfinished task carried over as OVERDUE
    overdue_tasks = [t for t in today_plan["tasks"] if t["id"] == "task-yesterday-unfinished"]
    assert len(overdue_tasks) == 1
    assert overdue_tasks[0]["status"] == "OVERDUE"


def test_today_plan_conflict_rule_blocking_prerequisite(monkeypatch):
    student_id = "conflict-student"
    database.delete_product_state(student_id)

    from domains.learning import vertical_slice
    # Mock build_graph to return a blocking gap with attempts > 0 and mastery < 55
    monkeypatch.setattr(vertical_slice, "build_graph", lambda uid: {
        "nodes": [],
        "gaps": [{"topic": "Quadratic Equations", "attempts": 2, "mastery": 35}],
        "weak_topics": [],
        "mastered_topics": []
    })

    plan = database.get_or_create_today_plan(student_id)
    # The Next Action is to repair Quadratic Equations
    # Any other progression lesson task in the plan must be marked BLOCKED
    blocked_tasks = [t for t in plan["tasks"] if t["status"] == "BLOCKED"]
    for t in blocked_tasks:
        assert t["blocked_reason"] is not None
        assert "prerequisite" in t["blocked_reason"].lower()

