"""Distributed-capable rate limiting.

Redis is used when REDIS_URL is configured; development/test falls back to a
bounded in-process limiter. Production configuration validation requires Redis
for multi-instance deployments.
"""
from collections import defaultdict, deque
from threading import Lock
import ipaddress
import time
from fastapi import HTTPException, Request
from .config import settings

try:
    import redis
except ImportError:
    redis = None

class RateLimiter:
    def __init__(self):
        self._hits = defaultdict(deque)
        self._lock = Lock()
        self._max_keys = 10000
        self._redis = None
        url = getattr(settings, "redis_url", "")
        if url and redis:
            try:
                self._redis = redis.Redis.from_url(url, decode_responses=True, socket_connect_timeout=1, socket_timeout=1)
                self._redis.ping()
            except Exception:
                self._redis = None

    def check(self, key: str, limit: int, window: int):
        if self._redis is not None:
            bucket = f"educore:rl:{key}"
            try:
                pipe = self._redis.pipeline()
                pipe.incr(bucket)
                pipe.expire(bucket, window)
                count, _ = pipe.execute()
                if int(count) > limit:
                    raise HTTPException(status_code=429, detail="Too many attempts. Please try again later.", headers={"Retry-After": str(window)})
                return
            except HTTPException:
                raise
            except Exception:
                self._redis = None
                graceful_cloud = (
                    __import__("os").environ.get("RENDER", "").strip().lower() == "true"
                    or __import__("os").environ.get("LYCEUM_GRACEFUL_BOOT", "").strip().lower() in {"1", "true", "yes"}
                ) and __import__("os").environ.get("LYCEUM_STRICT_BOOT", "0").strip().lower() not in {"1", "true", "yes"}
                if settings.production and settings.require_redis and not graceful_cloud:
                    raise HTTPException(status_code=503, detail="Rate limiting service unavailable")
        graceful_cloud = (
            __import__("os").environ.get("RENDER", "").strip().lower() == "true"
            or __import__("os").environ.get("LYCEUM_GRACEFUL_BOOT", "").strip().lower() in {"1", "true", "yes"}
        ) and __import__("os").environ.get("LYCEUM_STRICT_BOOT", "0").strip().lower() not in {"1", "true", "yes"}
        if settings.production and settings.require_redis and self._redis is None and not graceful_cloud:
            raise HTTPException(status_code=503, detail="Distributed rate limiting is required in production")
        now = time.monotonic()
        with self._lock:
            q = self._hits[key]
            while q and now - q[0] > window: q.popleft()
            if len(q) >= limit:
                retry = max(1, int(window - (now - q[0])))
                raise HTTPException(status_code=429, detail="Too many attempts. Please try again later.", headers={"Retry-After": str(retry)})
            q.append(now)
            if len(self._hits) > self._max_keys:
                stale = [k for k,v in self._hits.items() if not v or now-v[-1] > window]
                for k in stale[:max(1,len(stale)//2)]: self._hits.pop(k,None)

limiter = RateLimiter()

def _trusted_proxy(peer: str) -> bool:
    if not peer or not settings.trusted_proxy_cidrs:
        return False
    try:
        address = ipaddress.ip_address(peer)
    except ValueError:
        return False
    for cidr in settings.trusted_proxy_cidrs:
        try:
            if address in ipaddress.ip_network(cidr, strict=False):
                return True
        except ValueError:
            continue
    return False

def client_key(request: Request, scope: str, identity: str = "") -> str:
    # Never trust a client-supplied X-Forwarded-For header directly. Only use
    # it when the immediate peer is an explicitly configured trusted proxy.
    peer = request.client.host if request.client else "unknown"
    host = peer
    if _trusted_proxy(peer):
        # X-Forwarded-For is a proxy chain: walk right-to-left and use the
        # first syntactically valid address. The immediate peer is trusted;
        # arbitrary malformed entries therefore cannot forge the key.
        forwarded = [x.strip() for x in request.headers.get("x-forwarded-for", "").split(",") if x.strip()]
        for candidate in reversed(forwarded):
            try:
                ipaddress.ip_address(candidate)
                host = candidate
                break
            except ValueError:
                continue
    return f"{scope}:{host}:{identity.lower().strip()}"

def check_auth_rate(request: Request, scope: str, identity: str = "", limit: int | None = None):
    limiter.check(client_key(request, scope, identity), limit or settings.login_limit, settings.rate_window_seconds)
