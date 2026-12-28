"""
Comprehensive verification tests for all 4 Great Lyceum pillars:
1. Complete Personal Learning Progress Cloud Sync (auth, optimistic locking, per-user isolation)
2. Verified Institutional Onboarding (request -> platform_admin approval -> scoped invite -> redeem)
3. Secure Account Recovery (zero enumeration, SHA-256 hashed token, single-use, password update)
4. Live Multiplayer Study Rooms (two authenticated scholars, non-member 403, persisted chat, safety block, leave)

Runs identically against isolated SQLite AND real PostgreSQL 18!
"""
import os
from datetime import datetime, timedelta, timezone
from fastapi.testclient import TestClient

import auth
import database
from main import app
from routers.school_extended import set_recovery_delivery_hook


def _mk_user(uid: str, name: str, email: str, role: str, password: str = "StrongPass123!"):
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


def test_1_cloud_personal_learning_progress_sync_and_isolation():
    database.init_db()
    client = TestClient(app)

    tok_a = _mk_user("sync_student_a", "Aarav Sync", "aarav.sync@example.test", "student")
    tok_b = _mk_user("sync_student_b", "Meera Sync", "meera.sync@example.test", "student")

    # Unauthenticated blocked
    assert client.get("/api/school/sync").status_code == 401

    # Reset clean for user A
    assert client.post("/api/school/sync/reset", headers=_hdr(tok_a)).status_code == 200
    initial = client.get("/api/school/sync", headers=_hdr(tok_a))
    assert initial.status_code == 200
    assert initial.json()["version"] == 0

    # Device 1 saves full personal learning progress (Matrices, bookmarks, watch history, flashcards)
    save1 = client.post(
        "/api/school/sync",
        headers=_hdr(tok_a),
        json={
            "version": 0,
            "matrices_progress": {"independentCorrect": True, "completionPercent": 100},
            "bookmarks": {"lec-matrices-intro": [{"timestamp": "02:15", "label": "Row x Col"}]},
            "watch_history": [{"lectureId": "lec-matrices-intro", "openedAt": "2026-12-28T10:00:00Z"}],
            "flashcards": [{"front": "det([[a,b],[c,d]])", "back": "ad - bc"}],
        },
    )
    assert save1.status_code == 200
    assert save1.json()["version"] == 1

    # Device 2 (fresh read as same user) restores exact state
    restored = client.get("/api/school/sync", headers=_hdr(tok_a)).json()
    assert restored["version"] == 1
    assert restored["payload"]["matrices_progress"]["completionPercent"] == 100
    assert restored["payload"]["bookmarks"]["lec-matrices-intro"][0]["timestamp"] == "02:15"

    # Stale version conflict rejected (409) so concurrent device cannot silently overwrite
    stale = client.post(
        "/api/school/sync",
        headers=_hdr(tok_a),
        json={"version": 0, "matrices_progress": {"completionPercent": 20}},
    )
    assert stale.status_code == 409

    # Strict user isolation: User B sees zero of User A's progress
    b_res = client.get("/api/school/sync", headers=_hdr(tok_b)).json()
    assert b_res["user_id"] == "sync_student_b"
    assert b_res["payload"] == {}


def test_2_verified_institutional_onboarding_and_scoped_invites():
    database.init_db()
    client = TestClient(app)

    tok_admin = _mk_user("plat_admin_1", "Platform Admin", "plat.admin@example.test", "admin")
    tok_principal = _mk_user("principal_1", "Dr. Rao", "principal@deccan.test", "teacher")
    tok_student = _mk_user("join_student_1", "Kiran Student", "kiran@deccan.test", "student")

    # 1. Educator requests institutional onboarding -> starts pending (NOT auto-approved)
    req_res = client.post(
        "/api/school/onboarding/request",
        headers=_hdr(tok_principal),
        json={"institution_name": "Deccan Science Junior College", "board": "TSBIE MPC", "city": "Hyderabad"},
    )
    assert req_res.status_code == 201
    req_id = req_res.json()["id"]
    assert req_res.json()["status"] == "pending"

    # 2. Student or requester CANNOT self-approve (403)
    assert client.post(f"/api/school/onboarding/{req_id}/approve", headers=_hdr(tok_student)).status_code == 403
    assert client.post(f"/api/school/onboarding/{req_id}/approve", headers=_hdr(tok_principal)).status_code == 403

    # 3. Platform admin approves -> creates institution + grants institution_admin + initial invite
    app_res = client.post(f"/api/school/onboarding/{req_id}/approve", headers=_hdr(tok_admin))
    assert app_res.status_code == 200
    iid = app_res.json()["institution_id"]
    assert app_res.json()["approved"] is True

    # 4. Student cannot create invite codes (403)
    assert (
        client.post(
            f"/api/school/institutions/{iid}/invites",
            headers=_hdr(tok_student),
            json={"role": "teacher", "max_uses": 5},
        ).status_code
        == 403
    )

    # 5. Verified institution_admin creates a single-use student invite code
    inv_res = client.post(
        f"/api/school/institutions/{iid}/invites",
        headers=_hdr(tok_principal),
        json={"role": "student", "max_uses": 1, "expires_hours": 24},
    )
    assert inv_res.status_code == 201
    code = inv_res.json()["code"]

    # 6. Student redeems valid invite code -> joins with server-defined 'student' role
    red_res = client.post("/api/school/onboarding/redeem", headers=_hdr(tok_student), json={"code": code})
    assert red_res.status_code == 200
    assert red_res.json()["role"] == "student"
    assert red_res.json()["institution_id"] == iid

    # 7. Exhausted single-use code rejected (409) for another user
    tok_other = _mk_user("join_student_2", "Other Student", "other@deccan.test", "student")
    exhausted = client.post("/api/school/onboarding/redeem", headers=_hdr(tok_other), json={"code": code})
    assert exhausted.status_code == 409


def test_3_secure_account_recovery_zero_enumeration_and_single_use():
    database.init_db()
    client = TestClient(app)

    _mk_user("rec_user_1", "Recovery Learner", "recover.me@example.test", "student", password="OldPassword99!")
    captured: list[tuple[str, str, str]] = []
    set_recovery_delivery_hook(lambda uid, email, raw_tok: captured.append((uid, email, raw_tok)))

    try:
        # 1. Non-existent email returns identical generic 200 (zero enumeration, no token leaked!)
        r_unknown = client.post("/api/school/recovery/request", json={"email": "nobody@example.test"})
        assert r_unknown.status_code == 200
        assert "token" not in r_unknown.text.lower()
        assert len(captured) == 0

        # 2. Existing email returns identical generic 200 and dispatches token only to delivery hook
        r_known = client.post("/api/school/recovery/request", json={"email": "recover.me@example.test"})
        assert r_known.status_code == 200
        assert r_known.json()["message"] == r_unknown.json()["message"]
        assert len(captured) == 1
        raw_token = captured[0][2]
        assert raw_token not in r_known.text

        # 3. Confirm recovery with new password -> updates scrypt hash cleanly
        r_conf = client.post(
            "/api/school/recovery/confirm",
            json={"token": raw_token, "new_password": "NewStrongPassword2027!"},
        )
        assert r_conf.status_code == 200
        assert r_conf.json()["recovered"] is True

        # 4. Replay of same token MUST fail (400)
        r_replay = client.post(
            "/api/school/recovery/confirm",
            json={"token": raw_token, "new_password": "AnotherPassword2027!"},
        )
        assert r_replay.status_code == 400

        # 5. Verify old password rejected and new password verified against DB
        with database.engine.connect() as db:
            row = db.execute(
                database.select(database.users.c.password_hash, database.users.c.salt).where(
                    database.users.c.user_id == "rec_user_1"
                )
            ).mappings().first()
            assert not auth.verify_password("OldPassword99!", row["password_hash"], row["salt"])
            assert auth.verify_password("NewStrongPassword2027!", row["password_hash"], row["salt"])
    finally:
        set_recovery_delivery_hook(None)


def test_4_live_multiplayer_study_rooms_two_scholars_and_safety():
    database.init_db()
    client = TestClient(app)

    tok_a = _mk_user("room_scholar_a", "Aarav Room", "aarav.room@example.test", "student")
    tok_b = _mk_user("room_scholar_b", "Meera Room", "meera.room@example.test", "student")

    # 1. Scholar A creates a Matrices study room
    c_res = client.post(
        "/api/study-rooms",
        headers=_hdr(tok_a),
        json={"topic": "Matrices Paper 1A", "title": "TSBIE MPC Matrices Live Room"},
    )
    assert c_res.status_code == 200
    room_id = c_res.json()["room_id"]

    # 2. Scholar B CANNOT read room messages before joining (403)
    assert client.get(f"/api/study-rooms/{room_id}/messages", headers=_hdr(tok_b)).status_code == 403

    # 3. Scholar B joins the room
    assert client.post(f"/api/study-rooms/{room_id}/join", headers=_hdr(tok_b)).status_code == 200

    # 4. Scholar A posts a live message -> Scholar B reads it -> Scholar B replies -> Scholar A reads it
    assert (
        client.post(
            f"/api/study-rooms/{room_id}/messages",
            headers=_hdr(tok_a),
            json={"message": "Check sign of (-2)*(5) = -10 in row-column product."},
        ).status_code
        == 200
    )
    b_msgs = client.get(f"/api/study-rooms/{room_id}/messages", headers=_hdr(tok_b)).json()["messages"]
    assert any("(-2)*(5) = -10" in m["message"] for m in b_msgs)

    assert (
        client.post(
            f"/api/study-rooms/{room_id}/messages",
            headers=_hdr(tok_b),
            json={"message": "Confirmed! 12 + (-10) = 2."},
        ).status_code
        == 200
    )
    a_msgs = client.get(f"/api/study-rooms/{room_id}/messages", headers=_hdr(tok_a)).json()["messages"]
    assert any("12 + (-10) = 2" in m["message"] for m in a_msgs)

    # 5. Safety block hides blocked user's messages immediately
    blk = client.post(
        "/api/study-rooms/safety",
        headers=_hdr(tok_a),
        json={"target_user_id": "room_scholar_b", "action": "block", "reason": "Test block filter", "room_id": room_id},
    )
    assert blk.status_code == 200
    a_msgs_after_block = client.get(f"/api/study-rooms/{room_id}/messages", headers=_hdr(tok_a)).json()["messages"]
    assert all(m["user_id"] != "room_scholar_b" for m in a_msgs_after_block)

    # 6. Scholar B leaves room -> read access revoked (403)
    assert client.delete(f"/api/study-rooms/{room_id}/leave", headers=_hdr(tok_b)).status_code == 200
    assert client.get(f"/api/study-rooms/{room_id}/messages", headers=_hdr(tok_b)).status_code == 403
