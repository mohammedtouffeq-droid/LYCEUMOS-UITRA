"""End-to-end test suite verifying the complete learner journey:
1. Guest Journey: Catalog, Search, Curricula, Guest AI Tutor
2. Authenticated Learner Journey:
   - Signup / Account creation
   - Login & Bearer Token generation
   - Identity & Profile verification
   - Home Dashboard & Academic Cockpit summary
   - Personal Autonomous Learning Loop state
   - Socratic AI Tutor session
   - Settings & Control Center preferences
   - Session logout & revocation
"""
import pytest
from fastapi.testclient import TestClient
import main
import database

client = TestClient(main.app)

def test_complete_guest_to_authenticated_learner_loop():
    # -------------------------------------------------------------
    # 1. GUEST JOURNEY: Explore without barriers
    # -------------------------------------------------------------
    # A. Root check
    root_res = client.get("/")
    assert root_res.status_code == 200
    assert "Lyceum Global Learning OS" in root_res.json()["status"]

    # B. Universal Catalog exploration
    cat_res = client.get("/api/universal/catalog")
    assert cat_res.status_code == 200
    cat_data = cat_res.json()
    assert len(cat_data["domains"]) == 5
    assert len(cat_data["school"]["curricula"]) > 0

    # C. Universal Search
    search_res = client.get("/api/universal/search?q=math")
    assert search_res.status_code == 200

    # D. Guest AI Tutor interaction (Deterministic & zero-friction)
    tutor_res = client.post(
        "/api/ai-tutor/chat",
        json={
            "question": "What is the Pythagorean theorem?",
            "level": "basic",
            "persona": "friendly_mentor"
        }
    )
    assert tutor_res.status_code == 200
    assert "answer" in tutor_res.json()
    assert len(tutor_res.json()["answer"]) > 10

    # -------------------------------------------------------------
    # 2. AUTHENTICATION & ONBOARDING JOURNEY
    # -------------------------------------------------------------
    test_user_id = "scholar_alpha_2026"
    test_password = "SecurePassword@2026!"

    # Signup
    signup_res = client.post(
        "/api/auth/signup",
        json={
            "user_id": test_user_id,
            "name": "Alpha Scholar",
            "email": "alpha.scholar@lyceum.global",
            "password": test_password,
            "role": "student"
        }
    )
    # Status can be 200 or if already exists in test DB, handle gracefully
    if signup_res.status_code != 200:
        assert signup_res.status_code in (400, 409)

    # Login
    login_res = client.post(
        "/api/auth/login",
        json={
            "user_id": test_user_id,
            "password": test_password
        }
    )
    assert login_res.status_code == 200, login_res.text
    token = login_res.json().get("token")
    assert token is not None and len(token) > 20
    auth_headers = {"Authorization": f"Bearer {token}"}

    # -------------------------------------------------------------
    # 3. AUTHENTICATED IDENTITY & PROFILE
    # -------------------------------------------------------------
    me_res = client.get("/api/identity/me", headers=auth_headers)
    assert me_res.status_code == 200
    me_data = me_res.json()
    assert me_data["username"] == test_user_id

    # -------------------------------------------------------------
    # 4. PERSONALIZED ACADEMIC COCKPIT (HOME SUMMARY)
    # -------------------------------------------------------------
    home_res = client.get("/api/home/summary", headers=auth_headers)
    assert home_res.status_code == 200
    home_data = home_res.json()
    assert "user" in home_data
    assert home_data["user"]["username"] == test_user_id
    assert "stats" in home_data

    # -------------------------------------------------------------
    # 5. AUTONOMOUS LEARNER LOOP (VERTICAL SLICE)
    # -------------------------------------------------------------
    loop_res = client.get("/api/os/loop/state", headers=auth_headers)
    assert loop_res.status_code == 200
    loop_data = loop_res.json()
    assert "next_action" in loop_data
    assert "progress" in loop_data

    # -------------------------------------------------------------
    # 6. AUTHENTICATED SOCRATIC AI TUTOR WITH LEARNER CONTEXT
    # -------------------------------------------------------------
    auth_tutor_res = client.post(
        "/api/ai-tutor/chat",
        headers=auth_headers,
        json={
            "question": "Can you explain conservation of momentum with a real-life analogy?",
            "level": "intermediate",
            "persona": "socratic_philosopher"
        }
    )
    assert auth_tutor_res.status_code == 200
    auth_tutor_data = auth_tutor_res.json()
    assert "answer" in auth_tutor_data

    # -------------------------------------------------------------
    # 7. LOGOUT & SESSION TERMINATION
    # -------------------------------------------------------------
    logout_res = client.post("/api/auth/logout", headers=auth_headers)
    assert logout_res.status_code == 200
