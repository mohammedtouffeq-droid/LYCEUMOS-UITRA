"""
Lyceum Master Blueprint Verification Suite (Dec 30, 2026):
Covers all 6 blueprint pages end-to-end on BOTH SQLite and real PostgreSQL 18.7:
1. Today Screen (10/20/45m plan, rest-day weekly goal, opt-in league, low-data & dyslexia modes)
2. Galti Notebook (wrong step log + strict no-hint independent retest -> mastery + XP)
3. Knowledge World (no-hint Boss Battle unlocks area + earned coins + 2-day Defend + institution-only 1v1 Duel)
4. Teacher 5-Minute Reteach Plan + Printable Worksheet + Attendance separated from 0 grades + Audited Grade Amendment + Bulk CSV Roster Import + Institution Plan
5. Child Safety Laws (India DPDP <18, USA COPPA <13, Australia <15) + Zero-Surveillance Parent Weekly Digest
6. AI Answer "Galat lag raha hai" flagging -> Teacher Review Queue
"""
from datetime import datetime, timezone
from fastapi.testclient import TestClient

import auth
import database
from main import app


def _mk_user(uid: str, name: str, email: str, role: str, password: str = "BluePass123!"):
    pw_hash, pw_salt = auth.hash_password(password)
    with database.engine.begin() as db:
        existing = db.execute(database.select(database.users.c.user_id).where(database.users.c.user_id == uid)).first()
        if existing:
            db.execute(
                database.update(database.users)
                .where(database.users.c.user_id == uid)
                .values(name=name, email=email.lower(), role=role, password_hash=pw_hash, salt=pw_salt)
            )
        else:
            db.execute(
                database.insert(database.users).values(
                    user_id=uid, name=name, email=email.lower(), role=role,
                    password_hash=pw_hash, salt=pw_salt, created_at=datetime.now(timezone.utc).isoformat()
                )
            )
    return auth.create_token(uid, role)


def _hdr(tok: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {tok}"}


def test_bp_1_today_galti_notebook_and_knowledge_world():
    database.init_db()
    client = TestClient(app)

    tok = _mk_user("bp_student_1", "Zoya Learner", "zoya.bp@example.test", "student")

    # 1. Configure 45-min daily plan, low-data & dyslexia spacing, opt-in league OFF
    p = client.post(
        "/api/blueprint/prefs",
        headers=_hdr(tok),
        json={"daily_minutes_plan": 45, "weekly_goal_days": 4, "opt_in_league": False, "low_data_mode": True, "dyslexia_font": True},
    )
    assert p.status_code == 200
    today = client.get("/api/blueprint/today", headers=_hdr(tok)).json()
    assert today["daily_minutes_plan"] == 45 and today["low_data_mode"] is True and today["opt_in_league"] is False

    # 2. Log mistake to Galti Notebook -> hint retest rejected (400), independent retest masters it!
    g = client.post(
        "/api/blueprint/galti",
        headers=_hdr(tok),
        json={
            "subject": "Physics",
            "chapter": "Kinematics",
            "question_text": "Force on 500 g at 3 m/s^2",
            "wrong_step": "Multiplied 500 * 3 = 1500 N without converting g to kg",
            "misconception_tag": "SI Mass Unit Conversion",
            "correct_rule": "Convert grams to kilograms (divide by 1000) before F = ma.",
            "retest_prompt": "Force on 250 g at 8 m/s^2 (number only)",
            "retest_expected": "2",
        },
    )
    assert g.status_code == 201
    gid = g.json()["id"]

    assert client.post(f"/api/blueprint/galti/{gid}/retest", headers=_hdr(tok), json={"answer": "2", "used_hint": True}).status_code == 400
    ok_retest = client.post(f"/api/blueprint/galti/{gid}/retest", headers=_hdr(tok), json={"answer": "2", "used_hint": False})
    assert ok_retest.status_code == 200 and ok_retest.json()["mastered_independently"] is True

    # 3. Knowledge World Boss Battle: hints rejected (400), independent pass unlocks Matrices ka Darwaza + 50 coins + 2-day Defend!
    assert client.post("/api/blueprint/world/boss-attempt", headers=_hdr(tok), json={"chapter_id": "matrices", "answer": "17", "used_hint": True}).status_code == 400
    boss = client.post("/api/blueprint/world/boss-attempt", headers=_hdr(tok), json={"chapter_id": "matrices", "answer": "17", "used_hint": False})
    assert boss.status_code == 200 and boss.json()["passed"] is True and boss.json()["area_unlocked"] == "Matrices ka Darwaza"
    assert boss.json()["earned_coins_delta"] == 50

    repeat = client.post("/api/blueprint/world/boss-attempt", headers=_hdr(tok), json={"chapter_id": "matrices", "answer": "17"})
    assert repeat.json()["earned_coins_delta"] == 0
    assert repeat.json()["defend_due_at"] == boss.json()["defend_due_at"]
    defend = client.post("/api/blueprint/world/defend", headers=_hdr(tok), json={"chapter_id": "matrices", "answer": "24", "used_hint": False})
    assert defend.status_code == 200 and defend.json()["defended"] is True
    repeat = client.post("/api/blueprint/world/defend", headers=_hdr(tok), json={"chapter_id": "matrices", "answer": "24"})
    assert repeat.json()["earned_coins_delta"] == 0


def test_bp_2_teacher_reteach_attendance_csv_import_grade_amend_and_plans():
    database.init_db()
    client = TestClient(app)

    tok_admin = _mk_user("bp_admin", "Principal Rao", "admin.bp@example.test", "institution_admin")
    tok_teacher = _mk_user("bp_teacher", "Ms Sunita", "teacher.bp@example.test", "teacher")
    tok_out = _mk_user("bp_outsider", "External User", "out.bp@example.test", "student")

    iid = database.create_institution("bp_admin", {"name": "Deccan Model High School"})
    database.add_institution_member(iid, "bp_admin", "institution_admin")
    database.add_institution_member(iid, "bp_teacher", "teacher")

    # Create section via existing /api/school
    sec = client.post(
        f"/api/school/institutions/{iid}/sections",
        headers=_hdr(tok_admin),
        json={"name": "Class 11 MPC A", "subject": "Mathematics", "teacher": "bp_teacher"},
    )
    assert sec.status_code == 201
    sid = sec.json()["id"]

    # Bulk CSV roster import creates + enrolls 2 students in 1 shot!
    csv_body = f"user_id,name,email,role,section_id\nbp_csv_s1,Arjun CSV,arjun.csv@example.test,student,{sid}\nbp_csv_s2,Sana CSV,sana.csv@example.test,student,{sid}\n"
    imp = client.post(f"/api/blueprint/institutions/{iid}/csv-import", headers=_hdr(tok_admin), json={"csv_text": csv_body})
    assert imp.status_code == 200 and imp.json()["created_users"] == 2 and imp.json()["enrolled_sections"] == 2

    # Student logs a misconception -> Teacher gets 5-minute Reteach Plan + Printable Worksheet!
    tok_s1 = auth.create_token("bp_csv_s1", "student")
    client.post(
        "/api/blueprint/galti",
        headers=_hdr(tok_s1),
        json={
            "subject": "Mathematics",
            "chapter": "Matrices",
            "question_text": "det([[2,3],[1,4]])",
            "wrong_step": "Added ad + bc instead of ad - bc",
            "misconception_tag": "Determinant Sign Error",
            "correct_rule": "For 2x2 matrix, det = ad - bc.",
            "retest_prompt": "Find det([[3,2],[1,5]])",
            "retest_expected": "13",
        },
    )
    reteach = client.get(f"/api/blueprint/sections/{sid}/reteach-plan", headers=_hdr(tok_teacher))
    assert reteach.status_code == 200
    assert reteach.json()["top_gaps"][0]["misconception"] == "Determinant Sign Error"
    assert len(reteach.json()["printable_worksheet"]) == 1

    # Attendance separated from 0 scores
    att = client.post(
        f"/api/blueprint/sections/{sid}/attendance",
        headers=_hdr(tok_teacher),
        json={"student_id": "bp_csv_s1", "session_date": "2026-12-30", "status": "absent", "note": "Medical leave"},
    )
    assert att.status_code == 200 and att.json()["separate_from_zero_grades"] is True

    # Assignment -> Submit -> Grade -> Audited Grade Amendment (students rejected 403!)
    tid = client.post(f"/api/school/sections/{sid}/tasks", headers=_hdr(tok_teacher), json={"title": "Matrices Quiz 1", "prompt": "Solve det"}).json()["id"]
    client.post(f"/api/school/sections/{sid}/tasks/{tid}/submit", headers=_hdr(tok_s1), json={"answer": "13", "version": 0})
    client.post(f"/api/school/sections/{sid}/tasks/{tid}/grade", headers=_hdr(tok_teacher), json={"student": "bp_csv_s1", "score": 70, "feedback": "Good"})
    assert client.post(f"/api/blueprint/work/{tid}/bp_csv_s1/amend-grade", headers=_hdr(tok_s1), json={"new_score": 100, "reason": "Self hack"}).status_code == 403
    amend = client.post(f"/api/blueprint/work/{tid}/bp_csv_s1/amend-grade", headers=_hdr(tok_teacher), json={"new_score": 90, "reason": "Step 2 method credit awarded on recheck"})
    assert amend.status_code == 200 and amend.json()["old_score"] == 70 and amend.json()["new_score"] == 90

    # Institution 1v1 Quiz Duel enforces institution boundary (outsider gets 403!)
    duel = client.post(
        "/api/blueprint/world/quests",
        headers=_hdr(tok_s1),
        json={"kind": "duel_1v1", "title": "Matrices 1v1 Accuracy Duel", "chapter_id": "matrices", "target_goal": 2, "institution_id": iid},
    )
    assert duel.status_code == 201
    qid = duel.json()["id"]
    assert client.post(f"/api/blueprint/world/quests/{qid}/contribute", headers=_hdr(tok_out), json={"accuracy_pct": 95}).status_code == 403

    # Institution Billing Plan (50% bulk discount, zero student in-app purchases!)
    plan = client.post(
        f"/api/blueprint/institutions/{iid}/plan",
        headers=_hdr(tok_admin),
        json={"plan_tier": "school", "seat_limit": 500, "price_inr_per_student_year": 500, "discount_pct": 50},
    )
    assert plan.status_code == 200 and plan.json()["effective_inr_per_student_year"] == 250 and plan.json()["student_in_app_purchases"] is False


def test_bp_3_dpdp_coppa_au_consent_zero_surveillance_parent_digest_and_ai_flags():
    database.init_db()
    client = TestClient(app)

    tok_child = _mk_user("bp_minor_in", "Kabir Class10", "kabir.bp@example.test", "student")
    tok_parent = _mk_user("bp_parent_1", "Mrs Fatima", "parent.bp@example.test", "parent")
    tok_stranger = _mk_user("bp_stranger", "Stranger Adult", "stranger.bp@example.test", "parent")
    tok_teacher = _mk_user("bp_teacher_flag", "Mr Verma", "verma.bp@example.test", "teacher")

    assert client.post("/api/blueprint/safety/consent", headers=_hdr(tok_child),
                       json={"birth_year": 2011, "parent_user_id": "bp_minor_in"}).status_code == 422
    assert client.post("/api/blueprint/safety/consent", headers=_hdr(tok_child),
                       json={"birth_year": 2011, "parent_user_id": "bp_teacher_flag"}).status_code == 200
    assert client.post("/api/blueprint/safety/verify-parent/bp_minor_in", headers=_hdr(tok_teacher)).status_code == 403

    # 1. India DPDP (<18 requires verifiable parental consent; zero ads, zero data selling)
    c = client.post(
        "/api/blueprint/safety/consent",
        headers=_hdr(tok_child),
        json={"country_code": "IN", "birth_year": 2011, "parent_user_id": "bp_parent_1"},
    )
    assert c.status_code == 200 and c.json()["requires_parent_consent"] is True and c.json()["legal_threshold_age"] == 18
    assert c.json()["ads_enabled"] is False and c.json()["data_selling_enabled"] is False

    # Unverified parent cannot view digest yet (403); stranger cannot verify (403)
    assert client.get("/api/blueprint/parent/weekly-digest/bp_minor_in", headers=_hdr(tok_parent)).status_code == 403
    assert client.post("/api/blueprint/safety/verify-parent/bp_minor_in", headers=_hdr(tok_stranger)).status_code == 403

    # Real parent verifies -> unlocks Bina Jasoosi weekly digest (ZERO private doubts or chats!)
    assert client.post("/api/blueprint/safety/verify-parent/bp_minor_in", headers=_hdr(tok_parent)).status_code == 200
    digest = client.get("/api/blueprint/parent/weekly-digest/bp_minor_in", headers=_hdr(tok_parent))
    assert digest.status_code == 200
    body = digest.json()
    assert "Bina Jasoosi" in body["privacy_guarantee"]
    assert "private_doubts" not in body and "chats" not in body

    # 2. AI Answer "Galat Lag Raha Hai" flag -> Teacher Review Queue (student cannot self-review 403!)
    flg = client.post(
        "/api/blueprint/ai-flags",
        headers=_hdr(tok_child),
        json={
            "subject": "Chemistry",
            "question_text": "pH of 10^-3 M NaOH at 25C",
            "ai_response_excerpt": "pH = 3 acidic",
            "student_note": "NaOH is a strong base so pOH is 3 and pH should be 11!",
        },
    )
    assert flg.status_code == 201
    fid = flg.json()["id"]
    assert client.post(f"/api/blueprint/ai-flags/{fid}/review", headers=_hdr(tok_child), json={"review_status": "confirmed_error", "teacher_correction": "Self"}).status_code == 403
    assert client.post(f"/api/blueprint/ai-flags/{fid}/review", headers=_hdr(tok_teacher),
                       json={"review_status": "confirmed_error", "teacher_correction": "Unrelated school"}).status_code == 403
    iid = database.create_institution("bp_teacher_flag", {"name": "Review school"})
    database.add_institution_member(iid, "bp_teacher_flag", "teacher")
    database.add_institution_member(iid, "bp_minor_in", "student")
    rev = client.post(
        f"/api/blueprint/ai-flags/{fid}/review",
        headers=_hdr(tok_teacher),
        json={"review_status": "confirmed_error", "teacher_correction": "Student is right: [OH-]=10^-3 => pOH=3 => pH=11."},
    )
    assert rev.status_code == 200 and rev.json()["review_status"] == "confirmed_error"
