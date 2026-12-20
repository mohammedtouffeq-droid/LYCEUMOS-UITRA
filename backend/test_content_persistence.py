"""Exercise the routed lesson and check-in paths on SQLite or migrated Postgres."""
import json
from uuid import uuid4

from fastapi import FastAPI
from fastapi.testclient import TestClient

import database
from deps import get_current_user_or_guest
from routers import content_engine

PACK = "in-telangana-ssc-10"
LESSON = f"/api/content/lessons/{PACK}/current"


def make_app():
    app = FastAPI()
    app.include_router(content_engine.router)
    return app


def question(client):
    lesson = client.get(LESSON)
    assert lesson.status_code == 200
    block = next(b for b in lesson.json()["blocks"] if b["block_type"] == "check_in_question")
    assert "12 C" in block["payload"]["choices"]
    return {"pack_id": PACK, "topic_slug": "current", "block_id": block["id"], "answer": "12 C"}


def test_guest_can_study_without_database_writes(monkeypatch):
    def unexpected(*args, **kwargs):
        raise AssertionError("Guest practice must stay private")

    for name in ("log_learning_event", "record_learning_answer", "get_learning_answer_records"):
        monkeypatch.setattr(database, name, unexpected)
    with TestClient(make_app()) as client:
        body = question(client)
        result = client.post("/api/content/interactive/evaluate", json=body)
        assert result.status_code == 200 and result.json()["is_correct"]
        assert client.get(LESSON + "-unknown").status_code == 404


def test_signed_in_check_in_retains_text_ids_and_numeric_history():
    database.init_db()
    uid = "checkin-" + uuid4().hex
    assert database.create_user(uid, "Practice", "student", "test", "test")
    app = make_app()
    app.dependency_overrides[get_current_user_or_guest] = lambda: {"user_id": uid, "role": "student"}
    with TestClient(app) as client:
        body = question(client)
        assert not database.get_learning_events(uid)
        for _ in range(2):
            result = client.post("/api/content/interactive/evaluate", json=body)
            assert result.status_code == 200 and result.json()["is_correct"]
    answers = database.get_learning_answer_records(uid)
    events = database.get_learning_events(uid)
    assert len(answers) == len(events) == 1
    assert answers[0]["question_id"] == body["block_id"]
    assert body["block_id"] in events[0]["entity_id"]
    database.log_learning_event(uid, "practice", "quiz", "23", {"correct": True})
    event = database.get_learning_events(uid)[0]
    assert event["entity_id"] == 23 and json.loads(event["metadata_json"])["correct"]
    database.record_learning_answer(uid, "Current", True, question_id=42)
    assert database.get_learning_answer_records(uid)[0]["question_id"] == 42


def test_lesson_errors_hide_internal_details(monkeypatch):
    def broken(*args, **kwargs):
        raise ValueError("private database failure")

    monkeypatch.setattr(content_engine, "get_composite_lesson", broken)
    with TestClient(make_app()) as client:
        response = client.get(LESSON)
        assert response.status_code == 500
        assert "private" not in response.text
