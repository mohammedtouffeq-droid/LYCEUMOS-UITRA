"""
database.level_g_api
--------------------
[Level G] Public API gateway persistence: API keys, usage events, session
summaries, and webhook delivery jobs.
"""

from .core import Column, ForeignKey, Integer, String, Table, Text, engine, metadata

api_keys = Table(
    "api_keys", metadata,
    Column("key_id", String, primary_key=True), Column("tenant_id", String, nullable=False), Column("name", String, nullable=False),
    Column("key_hash", String, nullable=False, unique=True), Column("plan", String, nullable=False, server_default="free"),
    Column("revoked", Integer, nullable=False, server_default="0"), Column("created_by", String, ForeignKey("users.user_id")), Column("created_at", String, nullable=False),
)
api_usage_events = Table(
    "api_usage_events", metadata,
    Column("event_id", String, primary_key=True), Column("key_id", String, ForeignKey("api_keys.key_id"), nullable=False), Column("tenant_id", String, nullable=False),
    Column("request_id", String, nullable=False), Column("route", String, nullable=False), Column("prompt_tokens", Integer, nullable=False), Column("completion_tokens", Integer, nullable=False),
    Column("latency_ms", String, nullable=False), Column("status", String, nullable=False), Column("session_id", String), Column("created_at", String, nullable=False),
)
api_sessions = Table(
    "api_sessions", metadata,
    Column("id", Integer, primary_key=True, autoincrement=True), Column("session_id", String, nullable=False), Column("tenant_id", String, nullable=False),
    Column("key_id", String), Column("route", String), Column("summary_json", Text), Column("created_at", String, nullable=False),
)
api_webhook_jobs = Table(
    "api_webhook_jobs", metadata,
    Column("job_id", String, primary_key=True), Column("tenant_id", String, nullable=False), Column("webhook_url", String, nullable=False),
    Column("status", String, nullable=False, server_default="queued"), Column("created_at", String, nullable=False),
)


# Level G tables are declared late in this legacy schema module; create them after declaration.
# Schema creation is owned by database.init_db() in development/test and Alembic in production.

