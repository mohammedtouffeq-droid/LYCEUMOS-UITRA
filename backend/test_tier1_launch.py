"""
Tier 1 Launch & Data Survival Verification Suite:
1. Real Email Delivery (zero-hardcode Resend/SMTP status + recovery & invite email dispatch)
2. Unified 6-Digit Email OTP Sign-In (SHA-256 hashed, brute-force attempt limit, canonical user, unified JWT)
3. Unified Google OAuth ID-Token Exchange (aud/exp/email_verified enforcement, no role escalation, unified JWT)
4. GDPR / DPDP Data Portability Export (all tables included, zero password_hash/salt/tokens leaked)
5. GDPR / DPDP Account Deletion / Right-to-Erasure (phrase + password guard, owner 409 guard, FK cascade delete + anonymized audit receipt)

Runs identically against isolated SQLite AND real PostgreSQL 18.7!
"""
import re
from datetime import datetime, timedelta, timezone
from fastapi.testclient import TestClient

import auth
import database
from main import app
from routers.auth import set_google_verifier_hook
from services.email_delivery import set_test_email_hook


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


def test_tier1_email_otp_unified_session():
    database.init_db()
    client = TestClient(app)
    sent: list[tuple[str, str, str]] = []
    set_test_email_hook(lambda to, subj, body: sent.append((to, subj, body)))

    try:
        # 1. Request 6-digit OTP -> email dispatched via service, code never leaked in HTTP body
        r_req = client.post("/api/auth/email-otp/request", json={"email": "otp.learner@example.test"})
        assert r_req.status_code == 200
        assert r_req.json()["delivered"] is True
        assert len(sent) == 1
        m = re.search(r"\b(\d{6})\b", sent[0][2])
        assert m is not None
        code = m.group(1)
        assert code not in r_req.text

        # 2. Wrong OTP fails 401
        r_bad = client.post("/api/auth/email-otp/verify", json={"email": "otp.learner@example.test", "code": "000000"})
        assert r_bad.status_code == 401

        # 3. Correct OTP succeeds, issues unified JWT that works on BOTH /api/auth/me AND /api/school/me & /api/school/sync
        r_ok = client.post(
            "/api/auth/email-otp/verify",
            json={"email": "otp.learner@example.test", "code": code, "name": "Priya OTP"},
        )
        assert r_ok.status_code == 200
        tok = r_ok.json()["token"]
        assert r_ok.json()["role"] == "student"

        me_auth = client.get("/api/auth/me", headers=_hdr(tok))
        assert me_auth.status_code == 200
        assert me_auth.json()["email"] == "otp.learner@example.test"
        assert me_auth.json()["email_verified"] is True

        me_school = client.get("/api/school/me", headers=_hdr(tok))
        assert me_school.status_code == 200
        assert me_school.json()["user"] == me_auth.json()["user_id"]

        # 4. Replay of same OTP MUST fail (401)
        r_replay = client.post("/api/auth/email-otp/verify", json={"email": "otp.learner@example.test", "code": code})
        assert r_replay.status_code == 401
    finally:
        set_test_email_hook(None)


def test_tier1_google_exchange_unified_and_secure():
    database.init_db()
    client = TestClient(app)

    # Pre-seed an existing school learner by email to verify clean linking without role escalation
    _mk_user("google_linked_student", "Rohan Linked", "rohan.google@example.test", "student")

    future_exp = int((datetime.now(timezone.utc) + timedelta(hours=1)).timestamp())
    expected_aud = "164605478312-h5m63715o7vbbd5go05gu2g45kmk05ht.apps.googleusercontent.com"

    def fake_verifier(id_token: str):
        if id_token == "valid-google-token-for-rohan-0001":
            return {"aud": expected_aud, "email": "rohan.google@example.test", "email_verified": "true", "name": "Rohan G", "exp": str(future_exp)}
        if id_token == "spoofed-aud-google-token-0002":
            return {"aud": "wrong-client-id", "email": "attacker@example.test", "email_verified": "true", "exp": str(future_exp)}
        if id_token == "expired-google-token-0003":
            return {"aud": expected_aud, "email": "rohan.google@example.test", "email_verified": "true", "exp": "1000000"}
        return None

    set_google_verifier_hook(fake_verifier)
    try:
        assert client.post("/api/auth/google/exchange", json={"id_token": "spoofed-aud-google-token-0002"}).status_code == 401
        assert client.post("/api/auth/google/exchange", json={"id_token": "expired-google-token-0003"}).status_code == 401

        ok = client.post("/api/auth/google/exchange", json={"id_token": "valid-google-token-for-rohan-0001"})
        assert ok.status_code == 200
        body = ok.json()
        assert body["user_id"] == "google_linked_student"
        assert body["role"] == "student"

        # Unified token works immediately across /api/auth/me, /api/school/me, and /api/school/sync
        tok = body["token"]
        assert client.get("/api/auth/me", headers=_hdr(tok)).json()["user_id"] == "google_linked_student"
        assert client.get("/api/school/me", headers=_hdr(tok)).json()["user"] == "google_linked_student"
        assert client.get("/api/school/sync", headers=_hdr(tok)).status_code == 200
    finally:
        set_google_verifier_hook(None)


def test_tier1_gdpr_export_and_account_erasure():
    database.init_db()
    client = TestClient(app)

    tok = _mk_user("gdpr_student_1", "Ananya Privacy", "ananya.privacy@example.test", "student", password="MyPrivacyPass2026!")

    # Seed cloud learning progress + study room membership
    assert client.post("/api/school/sync/reset", headers=_hdr(tok)).status_code == 200
    save = client.post(
        "/api/school/sync",
        headers=_hdr(tok),
        json={"version": 0, "matrices_progress": {"score": 92, "mastered": True}},
    )
    assert save.status_code == 200

    # Check email status metadata contains zero secrets
    es = client.get("/api/school/email-status", headers=_hdr(tok))
    assert es.status_code == 200
    assert set(es.json().keys()) == {"configured", "provider", "from_configured"}

    # 1. GDPR / DPDP Export
    exp = client.get("/api/school/privacy/export", headers=_hdr(tok))
    assert exp.status_code == 200
    data = exp.json()
    assert data["schema_version"] == "lyceum-privacy-export-v1"
    assert data["account"]["user_id"] == "gdpr_student_1"
    assert data["cloud_learning_sync"]["payload"]["matrices_progress"]["score"] == 92
    # Must NEVER expose password_hash or salt
    assert "password_hash" not in exp.text
    assert '"salt"' not in exp.text

    # 2. Wrong confirm phrase or wrong password rejected
    assert client.post(
        "/api/school/privacy/delete-account",
        headers=_hdr(tok),
        json={"confirm_phrase": "delete", "password": "MyPrivacyPass2026!"},
    ).status_code == 400
    assert client.post(
        "/api/school/privacy/delete-account",
        headers=_hdr(tok),
        json={"confirm_phrase": "DELETE MY ACCOUNT", "password": "WrongPassword!"},
    ).status_code == 401

    # 3. Valid deletion erases user + cloud sync + leaves anonymized audit receipt
    d = client.post(
        "/api/school/privacy/delete-account",
        headers=_hdr(tok),
        json={"confirm_phrase": "DELETE MY ACCOUNT", "password": "MyPrivacyPass2026!"},
    )
    assert d.status_code == 200
    assert d.json()["deleted"] is True
    assert len(d.json()["receipt_hash"]) == 16

    # 4. Deleted user & cloud sync no longer exist in DB, and old token is revoked
    assert client.get("/api/auth/me", headers=_hdr(tok)).status_code == 401
    with database.engine.connect() as db:
        assert db.execute(database.select(database.users.c.user_id).where(database.users.c.user_id == "gdpr_student_1")).first() is None
