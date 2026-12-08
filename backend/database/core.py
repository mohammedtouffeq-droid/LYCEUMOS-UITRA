"""
database.core
-------------
Engine/connection setup shared by every module in this package: resolves
DATABASE_URL (SQLite by default, Postgres in production), creates the
SQLAlchemy Engine, and owns the single shared MetaData object that every
Table in this package registers itself against.

NOTE: this file lives one directory deeper than the old single-file
database.py did (backend/database/core.py vs backend/database.py), so the
default SQLite path below has an extra ".." to keep resolving to the same
backend/../data/educore.db location as before the refactor.
"""

import os
import json
import logging
import secrets
from datetime import datetime, date, timedelta, timezone
from sqlalchemy import (
    create_engine, MetaData, Table, Column, String, Integer, Text,
    ForeignKey, insert, update, select, delete, func, UniqueConstraint, Index, inspect
)

_logger = logging.getLogger("educore.database")
_default_sqlite_path = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "data", "educore.db"))
_default_sqlite_url = f"sqlite:///{_default_sqlite_path.replace(os.sep, '/')}"
env_db_url = os.environ.get("DATABASE_URL", "").strip().strip("'\"")

if not env_db_url or env_db_url.strip() in {"sqlite:///./data/educore.db", "sqlite:///data/educore.db", "sqlite:///educore.db"}:
    DATABASE_URL = _default_sqlite_url
else:
    DATABASE_URL = env_db_url

if DATABASE_URL.startswith("postgres://"):
    DATABASE_URL = DATABASE_URL.replace("postgres://", "postgresql+psycopg://", 1)
elif DATABASE_URL.startswith("postgresql://"):
    DATABASE_URL = DATABASE_URL.replace("postgresql://", "postgresql+psycopg://", 1)
DATABASE_URL = DATABASE_URL.strip().strip("'\"")

DB_BACKEND_MODE = "sqlite" if DATABASE_URL.startswith("sqlite") else "postgres"
DB_FALLBACK_REASON = ""


def _create_sqlite_engine(sqlite_url: str):
    if sqlite_url in {"sqlite://", "sqlite:///:memory:"}:
        from sqlalchemy.pool import StaticPool
        return create_engine(sqlite_url, pool_pre_ping=True, connect_args={"check_same_thread": False}, poolclass=StaticPool)
    if sqlite_url == _default_sqlite_url:
        try:
            os.makedirs(os.path.dirname(_default_sqlite_path), exist_ok=True)
        except OSError:
            import tempfile
            tmp_db = os.path.join(tempfile.gettempdir(), "lyceum_educore.db").replace(os.sep, "/")
            return create_engine(f"sqlite:///{tmp_db}", pool_pre_ping=True, connect_args={"check_same_thread": False})
    return create_engine(sqlite_url, pool_pre_ping=True, connect_args={"check_same_thread": False})


def _init_engine():
    global DATABASE_URL, DB_BACKEND_MODE, DB_FALLBACK_REASON
    if DATABASE_URL.startswith("sqlite"):
        DB_BACKEND_MODE = "sqlite"
        return _create_sqlite_engine(DATABASE_URL)

    strict_pg = os.environ.get("LYCEUM_STRICT_POSTGRES", "0").strip().lower() in {"1", "true", "yes"}
    try:
        pg_engine = create_engine(
            DATABASE_URL,
            pool_pre_ping=True,
            connect_args={"connect_timeout": 3},
        )
        if not strict_pg:
            with pg_engine.connect() as conn:
                conn.exec_driver_sql("SELECT 1")
        DB_BACKEND_MODE = "postgres"
        return pg_engine
    except Exception as exc:
        if strict_pg:
            raise
        DB_FALLBACK_REASON = str(exc).replace("\n", " ")[:200]
        _logger.warning(
            "Primary PostgreSQL DATABASE_URL unreachable (%s); failing over gracefully to local SQLite (%s) so LyceumOS stays online. Update DATABASE_URL to a persistent PostgreSQL database (e.g. Supabase) to restore cloud persistence.",
            DB_FALLBACK_REASON,
            _default_sqlite_path,
        )
        DATABASE_URL = _default_sqlite_url
        DB_BACKEND_MODE = "sqlite-fallback"
        return _create_sqlite_engine(DATABASE_URL)


engine = _init_engine()
metadata = MetaData()
