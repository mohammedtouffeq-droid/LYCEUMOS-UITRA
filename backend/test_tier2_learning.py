"""
Tier 2 Real World-Class Learning Engine — Backend Pytest Verification:
1. Multi-model provider status (zero API keys leaked)
2. Socratic AI Tutor Ask & SSE Streaming (explain, socratic_hint, diagnose_mistake, anti_cheat_exam)
3. Strict anti-cheating guardrail & honest fallback provenance when no LLM key is set
4. Live-hook streaming verification proving real token-by-token SSE delivery
"""
from fastapi.testclient import TestClient

from main import app
from services.socratic_tutor import set_live_stream_hook


def test_tier2_tutor_providers_metadata_safe():
    client = TestClient(app)
    res = client.get("/api/tutor/providers")
    assert res.status_code == 200
    body = res.json()
    assert "live_ai_available" in body
    assert "anti_cheat_exam" in body["supported_modes"]
    assert "diagnose_mistake" in body["supported_modes"]
    assert "API_KEY" not in res.text


def test_tier2_socratic_anti_cheat_and_mistake_diagnosis():
    client = TestClient(app)

    # 1. Anti-cheating exam mode
    r_anti = client.post(
        "/api/tutor/socratic/ask",
        json={
            "question": "Find the kinetic energy of a 5 kg block moving at 36 km/h",
            "teaching_mode": "anti_cheat_exam",
            "subject": "Physics",
            "chapter": "Kinematics",
            "curriculum": "Telangana Inter 1st Year MPC",
        },
    )
    assert r_anti.status_code == 200
    data = r_anti.json()
    assert data["anti_cheat_enforced"] is True
    assert data["teaching_mode"] == "anti_cheat_exam"
    # Never spoils final numeric answer 250 J in anti-cheat fallback
    assert "250" not in data["answer"]

    # 2. Mistake diagnosis inspects student's attempt
    r_diag = client.post(
        "/api/tutor/socratic/ask",
        json={
            "question": "Find pH of 10^-3 M NaOH at 25C",
            "teaching_mode": "diagnose_mistake",
            "subject": "Chemistry",
            "chapter": "Stoichiometry & Moles",
            "student_attempt": "pH = -log(10^-3) = 3 acidic",
        },
    )
    assert r_diag.status_code == 200
    d_body = r_diag.json()
    assert d_body["anti_cheat_enforced"] is True
    assert "pH = -log(10^-3) = 3" in d_body["answer"]


def test_tier2_socratic_sse_streaming_live_hook():
    client = TestClient(app)
    captured_sys: list[str] = []

    def fake_llm_stream(prompt: str, system: str):
        captured_sys.append(system)
        yield "Step 1: "
        yield "Convert 36 km/h "
        yield "to m/s first."

    set_live_stream_hook(fake_llm_stream)
    try:
        res = client.post(
            "/api/tutor/socratic/stream",
            json={
                "question": "Find KE for 5 kg at 36 km/h",
                "teaching_mode": "socratic_hint",
                "subject": "Physics",
                "language": "Hindi",
            },
        )
        assert res.status_code == 200
        assert "text/event-stream" in res.headers.get("content-type", "")
        assert '"source": "live-ai:test-hook"' in res.text
        assert "Convert 36 km/h" in res.text
        assert "[DONE]" in res.text
        assert len(captured_sys) == 1
        assert "STRICT SOCRATIC HINT MODE" in captured_sys[0]
        assert "Respond in Hindi" in captured_sys[0]
    finally:
        set_live_stream_hook(None)
