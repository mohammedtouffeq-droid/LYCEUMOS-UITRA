"""Phase 1 production hardening: retries, idempotency and durable DLQ."""
from __future__ import annotations
import json, random, time
from datetime import datetime, timezone, timedelta
from typing import Any, Callable
from sqlalchemy import Column, Integer, String, Text, Table, select, update, insert, delete
from sqlalchemy.exc import DBAPIError, OperationalError, IntegrityError
from .core import engine, metadata

idempotency_keys = Table(
    "idempotency_keys", metadata,
    Column("key", String(180), primary_key=True),
    Column("scope", String(120), primary_key=True),
    Column("request_hash", String(128), nullable=False),
    Column("status", String(30), nullable=False, server_default="processing"),
    Column("response_json", Text),
    Column("status_code", Integer),
    Column("created_at", String, nullable=False),
    Column("updated_at", String, nullable=False),
    Column("expires_at", String, nullable=False),
)

dead_letter_jobs = Table(
    "dead_letter_jobs", metadata,
    Column("id", String(80), primary_key=True),
    Column("queue", String(100), nullable=False),
    Column("job_type", String(120), nullable=False),
    Column("payload_json", Text, nullable=False),
    Column("attempts", Integer, nullable=False, server_default="0"),
    Column("max_attempts", Integer, nullable=False, server_default="5"),
    Column("status", String(30), nullable=False, server_default="dead"),
    Column("last_error", Text),
    Column("available_at", String),
    Column("created_at", String, nullable=False),
    Column("updated_at", String, nullable=False),
    Column("failed_at", String, nullable=False),
    Column("replayed_at", String),
    Column("replay_count", Integer, nullable=False, server_default="0"),
)


def utcnow() -> str:
    return datetime.now(timezone.utc).isoformat()


def is_retryable_db_error(exc: BaseException) -> bool:
    if not isinstance(exc, DBAPIError):
        return False
    text = str(exc).lower()
    return any(x in text for x in ("deadlock", "serialization failure", "could not serialize", "database is locked", "lock timeout", "40001", "40p01", "55p03"))


def transaction_with_retry(fn: Callable[[Any], Any], *, retries: int = 4, base_delay: float = 0.08, max_delay: float = 1.5):
    """Run a DB operation in a transaction, retrying only transient lock/deadlock errors."""
    retries = max(0, min(int(retries), 8))
    last = None
    for attempt in range(retries + 1):
        try:
            with engine.begin() as conn:
                return fn(conn)
        except (OperationalError, DBAPIError) as exc:
            last = exc
            if not is_retryable_db_error(exc) or attempt >= retries:
                raise
            delay = min(max_delay, base_delay * (2 ** attempt)) * (0.75 + random.random() * 0.5)
            time.sleep(delay)
    raise last  # pragma: no cover


def make_idempotency_key(key: str, scope: str, request_hash: str, ttl_hours: int = 24):
    key=str(key).strip()[:180]; scope=str(scope).strip()[:120]; request_hash=str(request_hash)[:128]
    if not key or not scope or not request_hash: raise ValueError("Idempotency key, scope and request hash are required.")
    now_dt=datetime.now(timezone.utc); now=now_dt.isoformat(); expires=(now_dt+timedelta(hours=max(1,int(ttl_hours)))).isoformat()
    for attempt in range(5):
        try:
            with engine.begin() as conn:
                row=conn.execute(select(idempotency_keys).where(idempotency_keys.c.key==key,idempotency_keys.c.scope==scope)).mappings().first()
                if row:
                    if str(row["expires_at"]) <= now:
                        conn.execute(delete(idempotency_keys).where(idempotency_keys.c.key==key,idempotency_keys.c.scope==scope))
                    elif row["request_hash"] != request_hash:
                        raise ValueError("Idempotency key was already used with a different request payload.")
                    else:
                        return dict(row)
                conn.execute(insert(idempotency_keys).values(key=key,scope=scope,request_hash=request_hash,status="processing",created_at=now,updated_at=now,expires_at=expires))
                return dict(conn.execute(select(idempotency_keys).where(idempotency_keys.c.key==key,idempotency_keys.c.scope==scope)).mappings().one())
        except IntegrityError:
            if attempt >= 4: raise
            time.sleep(0.01*(2**attempt))
    raise RuntimeError("Unable to establish idempotency state")

def complete_idempotency_key(key: str, scope: str, response: Any, status_code: int = 200):
    with engine.begin() as conn:
        conn.execute(update(idempotency_keys).where(idempotency_keys.c.key == key, idempotency_keys.c.scope == scope).values(status="completed", response_json=json.dumps(response, ensure_ascii=False, default=str), status_code=int(status_code), updated_at=utcnow()))


def fail_idempotency_key(key: str, scope: str, error: str):
    with engine.begin() as conn:
        conn.execute(update(idempotency_keys).where(idempotency_keys.c.key == key, idempotency_keys.c.scope == scope).values(status="failed", response_json=json.dumps({"error": str(error)}), status_code=500, updated_at=utcnow()))


def enqueue_dead_letter(job_id: str, queue: str, job_type: str, payload: dict, attempts: int, max_attempts: int, error: str):
    now=utcnow(); attempts=max(0,int(attempts)); max_attempts=max(1,int(max_attempts))
    values=dict(queue=str(queue)[:100],job_type=str(job_type)[:120],payload_json=json.dumps(payload,ensure_ascii=False,default=str),attempts=attempts,max_attempts=max_attempts,status="dead",last_error=str(error)[:8000],available_at=now,created_at=now,updated_at=now,failed_at=now,replay_count=0)
    def op(conn):
        existing=conn.execute(select(dead_letter_jobs.c.id).where(dead_letter_jobs.c.id==job_id)).first()
        if existing:
            conn.execute(update(dead_letter_jobs).where(dead_letter_jobs.c.id==job_id).values(**{k:v for k,v in values.items() if k not in {"created_at","replay_count"}}))
        else:
            conn.execute(insert(dead_letter_jobs).values(id=str(job_id)[:80],**values))
    transaction_with_retry(op)
    return job_id

def list_dead_letters(limit: int = 100, status: str | None = None):
    limit = max(1, min(int(limit), 500))
    with engine.connect() as conn:
        q = select(dead_letter_jobs).order_by(dead_letter_jobs.c.failed_at.desc()).limit(limit)
        if status:
            q = q.where(dead_letter_jobs.c.status == status)
        return [dict(r) for r in conn.execute(q).mappings().all()]


def replay_dead_letter(job_id: str):
    with engine.begin() as conn:
        row = conn.execute(select(dead_letter_jobs).where(dead_letter_jobs.c.id == job_id)).mappings().first()
        if not row:
            return None
        now = utcnow()
        conn.execute(update(dead_letter_jobs).where(dead_letter_jobs.c.id == job_id).values(status="queued", replay_count=int(row.get("replay_count") or 0) + 1, replayed_at=now, updated_at=now))
        return dict(row) | {"status": "queued", "replay_count": int(row.get("replay_count") or 0) + 1, "replayed_at": now}
