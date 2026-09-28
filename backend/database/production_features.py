"""Persistence for production completion features added after release v22."""
from __future__ import annotations
import json
from datetime import datetime, timezone
from sqlalchemy import Table, Column, String, Integer, Text, ForeignKey, UniqueConstraint, Index, insert, select, update, func
from .core import metadata, engine

media_assets = Table("media_assets", metadata,
    Column("id", String, primary_key=True), Column("owner_id", String, ForeignKey("users.user_id"), nullable=False),
    Column("source_key", String, nullable=False), Column("master_key", String), Column("status", String, nullable=False, server_default="queued"),
    Column("mime_type", String), Column("duration_seconds", Integer), Column("created_at", String, nullable=False), Column("updated_at", String, nullable=False))

hls_jobs = Table("hls_jobs", metadata,
    Column("id", String, primary_key=True), Column("media_id", String, ForeignKey("media_assets.id"), nullable=False),
    Column("status", String, nullable=False, server_default="queued"), Column("output_key", String), Column("error", Text),
    Column("created_at", String, nullable=False), Column("updated_at", String, nullable=False), UniqueConstraint("media_id", name="uq_hls_media"))

refund_requests = Table("refund_requests", metadata,
    Column("id", String, primary_key=True), Column("user_id", String, ForeignKey("users.user_id"), nullable=False),
    Column("payment_id", Integer, nullable=False), Column("provider_payment_id", String, nullable=False), Column("amount_minor", Integer, nullable=False),
    Column("currency", String, nullable=False), Column("reason", String), Column("status", String, nullable=False, server_default="requested"),
    Column("provider_refund_id", String), Column("created_at", String, nullable=False), Column("updated_at", String, nullable=False),
    UniqueConstraint("provider_payment_id", name="uq_refund_provider_payment"))

subscription_changes = Table("subscription_changes", metadata,
    Column("id", Integer, primary_key=True, autoincrement=True), Column("user_id", String, ForeignKey("users.user_id"), nullable=False),
    Column("from_plan", String), Column("to_plan", String, nullable=False), Column("change_type", String, nullable=False),
    Column("credit_minor", Integer, nullable=False, server_default="0"), Column("charge_minor", Integer, nullable=False, server_default="0"),
    Column("currency", String, nullable=False), Column("effective_at", String, nullable=False), Column("created_at", String, nullable=False))

ai_usage_events = Table("ai_usage_events", metadata,
    Column("id", Integer, primary_key=True, autoincrement=True), Column("user_id", String, ForeignKey("users.user_id"), nullable=False),
    Column("input_tokens", Integer, nullable=False, server_default="0"), Column("output_tokens", Integer, nullable=False, server_default="0"),
    Column("created_at", String, nullable=False), Index("ix_ai_usage_user_created", "user_id", "created_at"))

conversation_chunks = Table("conversation_chunks", metadata,
    Column("id", Integer, primary_key=True, autoincrement=True), Column("user_id", String, ForeignKey("users.user_id"), nullable=False),
    Column("session_id", String, nullable=False), Column("chunk_index", Integer, nullable=False), Column("summary", Text, nullable=False),
    Column("created_at", String, nullable=False), UniqueConstraint("user_id", "session_id", "chunk_index", name="uq_conversation_chunk"))

analytics_snapshots = Table("analytics_snapshots", metadata,
    Column("id", Integer, primary_key=True, autoincrement=True), Column("scope_type", String, nullable=False), Column("scope_id", String, nullable=False),
    Column("period", String, nullable=False), Column("payload_json", Text, nullable=False), Column("created_at", String, nullable=False),
    UniqueConstraint("scope_type", "scope_id", "period", name="uq_analytics_snapshot"))

rbac_permissions = Table("rbac_permissions", metadata,
    Column("id", Integer, primary_key=True, autoincrement=True), Column("role", String, nullable=False), Column("permission", String, nullable=False),
    Column("created_at", String, nullable=False), UniqueConstraint("role", "permission", name="uq_rbac_role_permission"))

notification_jobs = Table("notification_jobs", metadata,
    Column("id", String, primary_key=True), Column("user_id", String, ForeignKey("users.user_id"), nullable=False),
    Column("channel", String, nullable=False), Column("title", String, nullable=False), Column("body", Text, nullable=False),
    Column("payload_json", Text, nullable=False, server_default="{}"), Column("status", String, nullable=False, server_default="queued"),
    Column("attempts", Integer, nullable=False, server_default="0"), Column("last_error", Text), Column("created_at", String, nullable=False), Column("updated_at", String, nullable=False))

offline_sync_queue = Table("offline_sync_queue", metadata,
    Column("id", Integer, primary_key=True, autoincrement=True), Column("user_id", String, ForeignKey("users.user_id"), nullable=False),
    Column("op_id", String, nullable=False), Column("payload_json", Text, nullable=False), Column("status", String, nullable=False, server_default="pending"),
    Column("attempts", Integer, nullable=False, server_default="0"), Column("last_error", Text), Column("created_at", String, nullable=False), Column("updated_at", String, nullable=False),
    UniqueConstraint("user_id", "op_id", name="uq_offline_queue_user_op"))

DEFAULT_PERMISSIONS = {
    "student": ["learning.read", "learning.write", "ai.use", "profile.manage"],
    "teacher": ["learning.read", "learning.write", "ai.use", "classroom.manage", "content.ingest", "analytics.read"],
    "parent": ["family.read", "analytics.read"],
    "institution_admin": ["classroom.manage", "content.ingest", "analytics.read", "rbac.manage"],
    "platform_admin": ["*"],
    "content_creator": ["content.ingest", "content.publish"],
}

def _pf_now(): return datetime.now(timezone.utc).isoformat()

def has_permission(role: str, permission: str) -> bool:
    allowed = DEFAULT_PERMISSIONS.get(str(role), [])
    return "*" in allowed or permission in allowed

def seed_permissions():
    with engine.begin() as conn:
        for role, perms in DEFAULT_PERMISSIONS.items():
            for perm in perms:
                exists = conn.execute(select(rbac_permissions.c.id).where(rbac_permissions.c.role==role, rbac_permissions.c.permission==perm)).scalar_one_or_none()
                if not exists:
                    conn.execute(insert(rbac_permissions).values(role=role, permission=perm, created_at=_pf_now()))

def create_ai_usage(user_id: str, input_tokens: int, output_tokens: int):
    with engine.begin() as conn:
        conn.execute(insert(ai_usage_events).values(user_id=user_id, input_tokens=max(0,int(input_tokens)), output_tokens=max(0,int(output_tokens)), created_at=_pf_now()))

def ai_usage_today(user_id: str) -> dict:
    day=_pf_now()[:10]
    with engine.connect() as conn:
        row=conn.execute(select(func.coalesce(func.sum(ai_usage_events.c.input_tokens),0).label("input"),func.coalesce(func.sum(ai_usage_events.c.output_tokens),0).label("output")).where(ai_usage_events.c.user_id==user_id,ai_usage_events.c.created_at>=day)).mappings().one()
    return {"input_tokens":int(row["input"] or 0),"output_tokens":int(row["output"] or 0),"total_tokens":int(row["input"] or 0)+int(row["output"] or 0)}

def enqueue_offline(user_id: str, op_id: str, payload: dict):
    now=_pf_now()
    with engine.begin() as conn:
        existing=conn.execute(select(offline_sync_queue.c.id).where(offline_sync_queue.c.user_id==user_id,offline_sync_queue.c.op_id==op_id)).scalar_one_or_none()
        if existing: return int(existing)
        r=conn.execute(insert(offline_sync_queue).values(user_id=user_id,op_id=op_id,payload_json=json.dumps(payload),status="pending",created_at=now,updated_at=now))
        return int(r.inserted_primary_key[0])
