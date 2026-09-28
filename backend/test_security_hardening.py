import os, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
os.environ.setdefault("JWT_SECRET", "test-secret-key-for-edcore-security-tests-2026")
os.environ.setdefault("ENVIRONMENT", "test")
os.environ.pop("TRUSTED_PROXY_CIDRS", None)

from fastapi import Request
import auth
import dataclasses
import core.rate_limit as rate_limit
from core.rate_limit import client_key

def make_request(headers=None, host="10.0.0.5"):
    scope={"type":"http","method":"POST","path":"/api/auth/login","headers": [(k.lower().encode(),v.encode()) for k,v in (headers or {}).items()],"client":(host,1234),"scheme":"http","server":("test",80),"query_string":b""}
    return Request(scope)

def test_untrusted_forwarded_for_is_ignored():
    a=client_key(make_request({"X-Forwarded-For":"1.2.3.4"}),"login","alice")
    b=client_key(make_request({"X-Forwarded-For":"9.9.9.9"}),"login","alice")
    assert a == b
    assert "10.0.0.5" in a

def test_trusted_proxy_forwarded_for_is_used(monkeypatch):
    monkeypatch.setattr(rate_limit, "settings", dataclasses.replace(rate_limit.settings, trusted_proxy_cidrs=("10.0.0.0/8",)))
    a=client_key(make_request({"X-Forwarded-For":"1.2.3.4"},"10.0.0.5"),"login","alice")
    assert "1.2.3.4" in a

def test_token_revocation_in_local_test_mode():
    token=auth.create_token("alice","student")
    assert auth.verify_token(token)["user_id"] == "alice"
    assert auth.revoke_token(token) is True
    assert auth.verify_token(token) is None


def test_public_signup_cannot_create_privileged_role():
    from fastapi.testclient import TestClient
    from main import app
    with TestClient(app) as client:
        r=client.post('/api/auth/signup',json={'user_id':'not-admin-user','name':'Not Admin','password':'StrongPass123!','role':'institution_admin'})
        assert r.status_code == 422

def test_admin_email_allowlist_requires_verified_email():
    from routers import entitlements
    import database
    import auth
    original=set(entitlements.ADMIN_EMAILS)
    entitlements.ADMIN_EMAILS={'verified-admin@example.com'}
    try:
        assert entitlements.is_admin({'role':'student','email':'verified-admin@example.com','email_verified':0}) is False
        assert entitlements.is_admin({'role':'student','email':'verified-admin@example.com','email_verified':1}) is True
        assert entitlements.is_admin({'role':'institution_admin','email':'any@example.com','email_verified':0}) is True
    finally:
        entitlements.ADMIN_EMAILS=original
