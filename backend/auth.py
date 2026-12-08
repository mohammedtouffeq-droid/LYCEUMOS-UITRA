"""
auth.py
-------
Login system — dono roles support karta hai: "student" aur "teacher".
Password kabhi plain-text store nahi hota, hamesha hash hota hai.
Login ke baad token milta hai jo har request ke saath bhejna hota hai.
"""

import hashlib
import hmac
import os
import json
import time
import jwt
from uuid import uuid4

from core.config import settings

_revoked_local: set[str] = set()
_redis_retry_after: float = 0.0

def _graceful_redis_fallback() -> bool:
    return (
        os.environ.get("RENDER", "").strip().lower() == "true"
        or os.environ.get("LYCEUM_GRACEFUL_BOOT", "").strip().lower() in {"1", "true", "yes"}
    ) and os.environ.get("LYCEUM_STRICT_BOOT", "0").strip().lower() not in {"1", "true", "yes"}

def _redis():
    global _redis_retry_after
    if not settings.redis_url:
        return None
    now = time.monotonic()
    if now < _redis_retry_after:
        return None
    try:
        import redis
        client = redis.Redis.from_url(settings.redis_url, decode_responses=True, socket_connect_timeout=1, socket_timeout=1)
        client.ping()
        return client
    except Exception:
        _redis_retry_after = now + 60.0
        return None

JWT_SECRET = os.environ.get("JWT_SECRET", "dev-secret-change-this-before-deploy")
JWT_ALGORITHM = "HS256"
TOKEN_EXPIRY_SECONDS = int(os.environ.get("TOKEN_EXPIRY_SECONDS", str(60 * 60 * 2)))  # 2 hours by default

def hash_password(password: str) -> tuple:
    """Create a memory-hard scrypt password hash for new accounts.

    The salt is prefixed with ``scrypt$`` so legacy PBKDF2 records remain
    readable during a rolling migration. No plaintext password is stored.
    """
    salt = os.urandom(16)
    derived = hashlib.scrypt(password.encode(), salt=salt, n=2**14, r=8, p=1, dklen=32)
    return derived.hex(), "scrypt$" + salt.hex()

def verify_password(password: str, stored_hash: str, salt: str) -> bool:
    try:
        if salt.startswith("scrypt$"):
            raw_salt = bytes.fromhex(salt.split("$", 1)[1])
            test_hash = hashlib.scrypt(password.encode(), salt=raw_salt, n=2**14, r=8, p=1, dklen=32).hex()
        else:
            # Legacy PBKDF2 compatibility; new passwords are always scrypt.
            test_hash = hashlib.pbkdf2_hmac("sha256", password.encode(), salt.encode(), 100_000).hex()
        return hmac.compare_digest(test_hash, stored_hash)
    except (ValueError, TypeError):
        return False

def create_token(user_id: str, role: str) -> str:
    now = int(time.time())
    payload = {
        "user_id": user_id,
        "role": role,
        "iat": now,
        "jti": uuid4().hex,
        "exp": now + TOKEN_EXPIRY_SECONDS,
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

def revoke_token(token: str) -> bool:
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM], options={"verify_exp": False})
        jti = payload.get("jti")
        exp = int(payload.get("exp", int(time.time())))
        if not jti:
            return False
        ttl = max(1, exp - int(time.time()))
        client = _redis()
        if client is not None:
            client.setex(f"educore:auth:revoked:{jti}", ttl, "1")
            return True
        if settings.production and settings.auth_revoke_redis_required and not _graceful_redis_fallback():
            return False
        _revoked_local.add(jti)
        return True
    except jwt.InvalidTokenError:
        return False

def verify_token(token: str):
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        jti = payload.get("jti")
        if jti:
            client = _redis()
            if client is not None and client.exists(f"educore:auth:revoked:{jti}"):
                return None
            if client is None and settings.production and settings.auth_revoke_redis_required and not _graceful_redis_fallback():
                return None
            if jti in _revoked_local:
                return None
        return {"user_id": payload.get("user_id"), "role": payload.get("role"), "jti": jti}
    except jwt.ExpiredSignatureError:
        return None
    except jwt.InvalidTokenError:
        return None


def verify_apple_id_token(token: str, audience: str):
    """Verify Apple OIDC id_token against Apple's JWKS and standard claims."""
    import requests, jwt
    if not token: raise ValueError("Missing Apple id_token")
    jwks_url=os.getenv("APPLE_JWKS_URL","https://appleid.apple.com/auth/keys")
    keys=requests.get(jwks_url,timeout=10).json()["keys"]
    header=jwt.get_unverified_header(token)
    key=next((k for k in keys if k.get("kid")==header.get("kid")),None)
    if not key: raise ValueError("Unknown Apple signing key")
    payload=jwt.decode(token,jwt.algorithms.RSAAlgorithm.from_jwk(json.dumps(key)),algorithms=["RS256"],audience=audience,issuer="https://appleid.apple.com")
    return payload

def revoke_token_for_jti(jti: str, exp: int | None = None) -> bool:
    if not jti: return False
    import time as _time
    ttl=max(1,int((exp or (_time.time()+TOKEN_EXPIRY_SECONDS))-int(_time.time())))
    client=_redis()
    if client is not None:
        client.setex(f"educore:auth:revoked:{jti}",ttl,"1"); return True
    if settings.production and settings.auth_revoke_redis_required and not _graceful_redis_fallback(): return False
    _revoked_local.add(jti); return True
