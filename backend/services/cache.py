"""Optional Redis JSON cache with safe no-op fallback when Redis is not configured."""
from __future__ import annotations
import json, os
from typing import Callable, TypeVar

T = TypeVar("T")

def _client():
    url=os.getenv("REDIS_URL", "").strip()
    if not url: return None
    try:
        import redis
        return redis.Redis.from_url(url, decode_responses=True, socket_connect_timeout=1, socket_timeout=1)
    except Exception:
        return None

def get_json(key: str):
    c=_client()
    if not c: return None
    try:
        raw=c.get(key)
        return json.loads(raw) if raw else None
    except Exception:
        return None

def set_json(key: str, value, ttl: int = 30) -> bool:
    c=_client()
    if not c: return False
    try:
        c.setex(key, max(1,int(ttl)), json.dumps(value, separators=(",",":"), ensure_ascii=False))
        return True
    except Exception:
        return False

def remember_json(key: str, loader: Callable[[], T], ttl: int = 30) -> T:
    cached=get_json(key)
    if cached is not None: return cached
    value=loader()
    set_json(key, value, ttl)
    return value
