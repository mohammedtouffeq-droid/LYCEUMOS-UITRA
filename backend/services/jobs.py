"""Durable background-job dispatch with Redis in production and a bounded local fallback."""
import json, logging
from concurrent.futures import ThreadPoolExecutor
from core.config import settings
try:
    import redis
except ImportError:
    redis = None
log=logging.getLogger("educore.jobs")
_executor=ThreadPoolExecutor(max_workers=4, thread_name_prefix="educore-job")
_r=None
if settings.redis_url and redis:
    try:
        _r=redis.Redis.from_url(settings.redis_url, decode_responses=True, socket_connect_timeout=2, socket_timeout=2)
        _r.ping()
    except Exception as exc:
        log.warning("Redis unavailable: %s", exc); _r=None

def enqueue(fn, *args, **kwargs):
    if _r is not None and fn.__name__ == "_run_job" and len(args)==1 and not kwargs:
        _r.rpush("educore:jobs", json.dumps({"job_id": int(args[0])}))
        return None
    if settings.production:
        raise RuntimeError("Durable Redis queue is required in production; configure REDIS_URL")
    future=_executor.submit(fn,*args,**kwargs)
    future.add_done_callback(lambda f: log.exception("Background job failed", exc_info=f.exception()) if f.exception() else None)
    return future

def redis_connection(): return _r
