import pytest
from fastapi import HTTPException

from curriculum_engine import topic_assets
from curriculum_data.topic_curriculum_vault import resolve_topic, get_vault_topic
from routers.exam_engine import EvaluateSubmissionRequest, evaluate_student_submission


def test_lesson_aliases_are_scoped():
    pack = "in-telangana-ssc-10"
    assert resolve_topic(pack, "Mathematics", "Trigonometry", "Applications") == get_vault_topic("heights-and-distances")
    assert not resolve_topic(pack, "Mathematics", "Algebra", "Applications")
    assert "pH" in get_vault_topic("pH")["concept"]
    assert not get_vault_topic("graph")
    assert get_vault_topic("photosynthesis") != get_vault_topic("geography")


def test_unavailable_examples_are_not_invented():
    assets = topic_assets("in-telangana-ssc-10")
    assert len(assets) == 35 and all(a["example_status"] == "available" for a in assets)
    unavailable = [item for item in topic_assets("in-icse-10") if item["example_status"] == "unavailable"]
    assert unavailable and all("No worked example" in a["solved_example"] for a in unavailable)
    assert any(a["topic"] == "Ratios" and a["example_status"] == "available" for a in assets)


def test_written_work_never_gets_a_default_grade():
    with pytest.raises(HTTPException) as error:
        evaluate_student_submission(EvaluateSubmissionRequest(raw_submission_text="   "))
    assert error.value.status_code == 422
    for text in ["I don't know", "x = 2"]:
        result = evaluate_student_submission(EvaluateSubmissionRequest(raw_submission_text=text))
        assert result["status"] == "needs_review"
        assert result["percentage"] is result["total_marks_obtained"] is None


def test_authored_lessons_match_export():
    from scripts.export_lesson_index import export
    from curriculum_data.short_lessons import NOTES
    export(check=True)
    for entry in NOTES.values():
        check = entry["check_in"]
        assert 0 <= check["correct_index"] < len(set(check["choices"])) == len(check["choices"])
        assert len(entry["solved_example"].splitlines()) >= 3


def test_readiness_checks_required_cache_without_disclosing_errors(monkeypatch):
    from types import SimpleNamespace
    import main
    import redis

    monkeypatch.setattr(main, "settings", SimpleNamespace(
        require_redis=True, redis_url="redis://localhost", environment="production", app_version="test"
    ))
    monkeypatch.setattr(main.database, "health_check", lambda: None)

    def unavailable(*args, **kwargs):
        raise ConnectionError("private connection details")

    monkeypatch.setattr(redis.Redis, "from_url", unavailable)
    response = main.health_ready()
    assert response.status_code == 503
    assert b"private" not in response.body
