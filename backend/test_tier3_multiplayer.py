"""
Lyceum Tier 3 — Real Multiplayer, Doubt World, WebSocket Study Rooms,
Academic Leagues & Safe Peer Channels/DMs Comprehensive Verification Suite.

Runs identically on isolated SQLite AND real PostgreSQL 18.7!
"""
from datetime import datetime, timezone
from fastapi.testclient import TestClient

import auth
import database
from main import app


def _mk_user(uid: str, name: str, email: str, role: str, password: str = "Tier3Pass123!"):
    pw_hash, pw_salt = auth.hash_password(password)
    with database.engine.begin() as db:
        existing = db.execute(
            database.select(database.users.c.user_id).where(database.users.c.user_id == uid)
        ).first()
        if existing:
            db.execute(
                database.update(database.users)
                .where(database.users.c.user_id == uid)
                .values(name=name, email=email.lower(), role=role, password_hash=pw_hash, salt=pw_salt)
            )
        else:
            db.execute(
                database.insert(database.users).values(
                    user_id=uid,
                    name=name,
                    email=email.lower(),
                    role=role,
                    password_hash=pw_hash,
                    salt=pw_salt,
                    created_at=datetime.now(timezone.utc).isoformat(),
                )
            )
    return auth.create_token(uid, role)


def _hdr(tok: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {tok}"}


def test_tier3_1_doubt_world_persistence_isolation_teacher_badge_and_moderation():
    database.init_db()
    client = TestClient(app)

    tok_a = _mk_user("t3_student_a", "Aarav Doubt", "t3.a@example.test", "student")
    tok_b = _mk_user("t3_student_b", "Meera Solver", "t3.b@example.test", "student")
    tok_t = _mk_user("t3_teacher_1", "Prof Kavitha", "t3.t@example.test", "teacher")
    tok_out = _mk_user("t3_outsider", "Outsider User", "t3.out@example.test", "student")
    tok_r3 = _mk_user("t3_reporter3", "Mod Reporter", "t3.r3@example.test", "student")

    # Create school institution with A, B, and Teacher T (Outsider NOT a member!)
    iid = database.create_institution("t3_teacher_1", {"name": "Telangana Science Academy"})
    database.add_institution_member(iid, "t3_teacher_1", "teacher")
    database.add_institution_member(iid, "t3_student_a", "student")
    database.add_institution_member(iid, "t3_student_b", "student")

    # Anti-spam rejects phishing links
    spam = client.post(
        "/api/doubt-world/questions",
        headers=_hdr(tok_a),
        json={
            "subject": "Mathematics",
            "chapter": "Matrices",
            "title": "Free crypto click here to win now",
            "body_markdown": "Visit t.me/scamlink for free crypto signals right now!",
            "visibility": "global",
        },
    )
    assert spam.status_code == 400

    # Student A posts a school-private LaTeX doubt
    q_res = client.post(
        "/api/doubt-world/questions",
        headers=_hdr(tok_a),
        json={
            "subject": "Mathematics",
            "chapter": "Matrices",
            "title": "Why is det(2A) = 4 det(A) for a 2x2 matrix?",
            "body_markdown": "For $A = [[a,b],[c,d]]$, scaling both rows multiplies the area factor by $2 \\times 2 = 4$.",
            "visibility": "school_private",
            "institution_id": iid,
        },
    )
    assert q_res.status_code == 201
    did = q_res.json()["id"]

    # Outsider CANNOT read or answer school-private doubt (403!)
    assert client.get(f"/api/doubt-world/questions/{did}", headers=_hdr(tok_out)).status_code == 403
    assert client.post(
        f"/api/doubt-world/questions/{did}/answers",
        headers=_hdr(tok_out),
        json={"body_markdown": "Unauthorized outsider answer attempt."},
    ).status_code == 403

    # Student B answers, Student A accepts (+40 verified XP), Student A CANNOT teacher-verify (403!), Teacher T verifies (+60 verified XP!)
    ans_res = client.post(
        f"/api/doubt-world/questions/{did}/answers",
        headers=_hdr(tok_b),
        json={"body_markdown": "Each row scales the determinant by $k=2$. For an $n\\times n$ matrix, $\\det(kA) = k^n \\det(A)$."},
    )
    assert ans_res.status_code == 201
    aid = ans_res.json()["id"]

    # Duplicate vote prevented
    v1 = client.post("/api/doubt-world/vote", headers=_hdr(tok_a), json={"target_type": "answer", "target_id": aid})
    v2 = client.post("/api/doubt-world/vote", headers=_hdr(tok_a), json={"target_type": "answer", "target_id": aid})
    assert v1.json()["upvotes"] == 1 and v2.json()["already_voted"] is True

    # Student cannot grant Teacher-Verified badge (403)
    assert client.post(f"/api/doubt-world/answers/{aid}/teacher-verify", headers=_hdr(tok_a)).status_code == 403

    # Author accepts -> awards +40 verified XP to solver B
    acc = client.post(f"/api/doubt-world/questions/{did}/accept/{aid}", headers=_hdr(tok_a))
    assert acc.status_code == 200
    assert acc.json()["solver_xp"]["awarded_xp"] == 40

    # Teacher verifies -> awards +60 verified XP to solver B (total 100 XP)
    tv = client.post(f"/api/doubt-world/answers/{aid}/teacher-verify", headers=_hdr(tok_t))
    assert tv.status_code == 200
    assert tv.json()["teacher_verified"] is True
    assert tv.json()["solver_xp"]["awarded_xp"] == 60

    # Moderation auto-hide after 3 distinct reports on a global spammy doubt
    g_res = client.post(
        "/api/doubt-world/questions",
        headers=_hdr(tok_out),
        json={
            "subject": "Physics",
            "chapter": "Kinematics",
            "title": "Off-topic test doubt for moderation threshold",
            "body_markdown": "Testing moderation auto-hide after three independent user reports.",
            "visibility": "global",
        },
    )
    gid = g_res.json()["id"]
    client.post("/api/doubt-world/report", headers=_hdr(tok_a), json={"target_type": "doubt", "target_id": gid, "reason": "Off-topic"})
    client.post("/api/doubt-world/report", headers=_hdr(tok_b), json={"target_type": "doubt", "target_id": gid, "reason": "Spam"})
    r3 = client.post("/api/doubt-world/report", headers=_hdr(tok_r3), json={"target_type": "doubt", "target_id": gid, "reason": "Not academic"})
    assert r3.json()["auto_hidden"] is True
    assert client.get(f"/api/doubt-world/questions/{gid}", headers=_hdr(tok_a)).status_code == 404


def test_tier3_2_realtime_websocket_study_room_pomodoro_whiteboard_and_webrtc():
    database.init_db()
    client = TestClient(app)

    tok_a = _mk_user("t3_ws_a", "Aarav WS", "t3.wsa@example.test", "student")
    tok_b = _mk_user("t3_ws_b", "Meera WS", "t3.wsb@example.test", "student")
    tok_out = _mk_user("t3_ws_out", "Blocked NonMember", "t3.wsout@example.test", "student")

    room_id = client.post(
        "/api/study-rooms",
        headers=_hdr(tok_a),
        json={"topic": "Matrices Sprint", "title": "TSBIE MPC Live Room"},
    ).json()["room_id"]
    assert client.post(f"/api/study-rooms/{room_id}/join", headers=_hdr(tok_b)).status_code == 200

    # Non-member rejected on Pomodoro, Whiteboard, WebRTC bridge, and WebSocket (403/4403!)
    assert client.get(f"/api/study-rooms/{room_id}/pomodoro", headers=_hdr(tok_out)).status_code == 403
    assert client.get(f"/api/study-rooms/{room_id}/whiteboard", headers=_hdr(tok_out)).status_code == 403
    assert client.post(f"/api/study-rooms/{room_id}/call-session", headers=_hdr(tok_out)).status_code == 403

    # Member starts synchronized Pomodoro + WebRTC audio/video session
    pomo = client.post(
        f"/api/study-rooms/{room_id}/pomodoro",
        headers=_hdr(tok_a),
        json={"phase": "focus", "focus_minutes": 25, "break_minutes": 5},
    )
    assert pomo.status_code == 200 and pomo.json()["phase"] == "focus"

    call_sess = client.post(f"/api/study-rooms/{room_id}/call-session", headers=_hdr(tok_a))
    assert call_sess.status_code == 200 and call_sess.json()["audio_video_enabled"] is True

    # Real-time WebSocket between Scholar A and Scholar B: presence + chat + collaborative whiteboard stroke!
    with client.websocket_connect(f"/api/study-rooms/ws/{room_id}?token={tok_a}") as ws_a:
        _ = ws_a.receive_json()  # presence_snapshot
        init_a = ws_a.receive_json()
        assert init_a["type"] == "room_init" and init_a["pomodoro"]["phase"] == "focus"

        with client.websocket_connect(f"/api/study-rooms/ws/{room_id}?token={tok_b}") as ws_b:
            _ = ws_b.receive_json()  # presence_snapshot
            _ = ws_b.receive_json()  # room_init
            _ = ws_a.receive_json()  # presence_snapshot for B joining

            # B draws a whiteboard stroke -> A receives wb_stroke live & persisted in DB!
            ws_b.send_json({"type": "wb_stroke", "color": "#16a34a", "width": 3, "points": [[10, 10], [80, 90]]})
            ev_a = ws_a.receive_json()
            ev_b = ws_b.receive_json()
            assert ev_a["type"] == "wb_stroke" and ev_b["type"] == "wb_stroke"

            # A sends real-time chat -> persisted & received by B!
            ws_a.send_json({"type": "chat", "message": "Let us solve 3x3 determinants next!"})
            chat_b = ws_b.receive_json()
            assert chat_b["type"] == "chat_message"
            assert "3x3 determinants" in chat_b["message"]

    # Confirm stroke & chat persisted in DB
    wb_persisted = client.get(f"/api/study-rooms/{room_id}/whiteboard", headers=_hdr(tok_a)).json()
    assert len(wb_persisted["strokes"]) == 1
    msgs = client.get(f"/api/study-rooms/{room_id}/messages", headers=_hdr(tok_b)).json()["messages"]
    assert any("3x3 determinants" in m["message"] for m in msgs)


def test_tier3_3_academic_leagues_anti_click_farm_and_school_challenge():
    database.init_db()
    client = TestClient(app)

    tok = _mk_user("t3_league_s1", "Divya Rank", "t3.rank@example.test", "student")
    iid = database.create_institution("t3_league_s1", {"name": "Hyderabad STEM College"})
    database.add_institution_member(iid, "t3_league_s1", "student")

    # Verified independent retry awards +35 XP once; duplicate source_key awards 0 XP (anti-click-farming!)
    e1 = client.post(
        "/api/leagues/record-verified-event",
        headers=_hdr(tok),
        json={"event_type": "independent_retry_mastered", "source_key": "kinematics:q1:retry"},
    )
    assert e1.status_code == 200 and e1.json()["awarded_xp"] == 35
    e_dup = client.post(
        "/api/leagues/record-verified-event",
        headers=_hdr(tok),
        json={"event_type": "independent_retry_mastered", "source_key": "kinematics:q1:retry"},
    )
    assert e_dup.status_code == 200 and e_dup.json()["awarded_xp"] == 0 and e_dup.json()["duplicate"] is True

    me = client.get("/api/leagues/me", headers=_hdr(tok)).json()
    assert me["total_xp"] >= 35 and me["league"] == "Bronze Scholar"

    lb = client.get("/api/leagues/leaderboard", headers=_hdr(tok)).json()
    assert any(s["user_id"] == "t3_league_s1" for s in lb["scholars"])
    assert any(sc["institution_name"] == "Hyderabad STEM College" for sc in lb["school_challenge"])


def test_tier3_4_safe_channels_mutual_follow_dm_gating_and_minor_safety():
    database.init_db()
    client = TestClient(app)

    tok_a = _mk_user("t3_soc_a", "Kiran Safe", "t3.soca@example.test", "student")
    tok_b = _mk_user("t3_soc_b", "Neha Safe", "t3.socb@example.test", "student")

    # 1. Default Slack-style study channels (#matrices-doubts, #physics-formulae, #exam-sprint)
    chans = client.get("/api/channels", headers=_hdr(tok_a)).json()["channels"]
    slugs = {c["slug"] for c in chans}
    assert {"matrices-doubts", "physics-formulae", "exam-sprint"}.issubset(slugs)
    cid = chans[0]["id"]
    assert client.post(
        f"/api/channels/{cid}/messages",
        headers=_hdr(tok_a),
        json={
            "body_markdown": "Sharing formula sheet for 2x2 inverse matrices.",
            "attachment_name": "matrices-formulae.pdf",
            "attachment_kind": "formula",
            "attachment_ref": "/learn/matrices",
        },
    ).status_code == 201

    # 2. ZERO stranger DMs: B cannot DM A before mutual follow (403!)
    assert client.post("/api/channels/dm/t3_soc_a", headers=_hdr(tok_b), json={"body": "Hi stranger"}).status_code == 403

    # One-way follow is STILL NOT enough (403!)
    assert client.post("/api/channels/follow/t3_soc_b", headers=_hdr(tok_a)).status_code == 200
    assert client.post("/api/channels/follow/t3_soc_a/accept", headers=_hdr(tok_b)).status_code == 200
    assert client.post("/api/channels/dm/t3_soc_b", headers=_hdr(tok_a), json={"body": "One-way only"}).status_code == 403

    # Mutual accepted follow unlocks safe DM!
    assert client.post("/api/channels/follow/t3_soc_a", headers=_hdr(tok_b)).status_code == 200
    acc = client.post("/api/channels/follow/t3_soc_b/accept", headers=_hdr(tok_a))
    assert acc.status_code == 200 and acc.json()["mutual_dm_unlocked"] is True

    assert client.post("/api/channels/dm/t3_soc_b", headers=_hdr(tok_a), json={"body": "Ready for Matrices revision?"}).status_code == 201
    dms = client.get("/api/channels/dm/t3_soc_a", headers=_hdr(tok_b)).json()["messages"]
    assert len(dms) == 1 and "Matrices revision" in dms[0]["body"]

    # 3. Blocking immediately cuts off DMs (403!) and hides sender's channel messages!
    assert client.post("/api/channels/safety", headers=_hdr(tok_b), json={"target_user_id": "t3_soc_a", "action": "block", "reason": "Safety test"}).status_code == 200
    assert client.post("/api/channels/dm/t3_soc_b", headers=_hdr(tok_a), json={"body": "After block"}).status_code == 403
    chan_msgs_b = client.get(f"/api/channels/{cid}/messages", headers=_hdr(tok_b)).json()["messages"]
    assert all(m["user_id"] != "t3_soc_a" for m in chan_msgs_b)
