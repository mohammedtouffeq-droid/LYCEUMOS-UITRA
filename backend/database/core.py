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
import secrets
from datetime import datetime, date, timedelta, timezone
from sqlalchemy import (
    create_engine, MetaData, Table, Column, String, Integer, Text,
    ForeignKey, insert, update, select, delete, func, UniqueConstraint, Index, inspect
)

_default_sqlite_path = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "data", "educore.db"))
env_db_url = os.environ.get("DATABASE_URL", "").strip().strip("'\"")

if not env_db_url or env_db_url.strip() in {"sqlite:///./data/educore.db", "sqlite:///data/educore.db", "sqlite:///educore.db"}:
    DATABASE_URL = f"sqlite:///{_default_sqlite_path.replace(os.sep, '/')}"
else:
    DATABASE_URL = env_db_url

if DATABASE_URL.startswith("postgres://"):
    DATABASE_URL = DATABASE_URL.replace("postgres://", "postgresql+psycopg://", 1)
elif DATABASE_URL.startswith("postgresql://"):
    DATABASE_URL = DATABASE_URL.replace("postgresql://", "postgresql+psycopg://", 1)
DATABASE_URL = DATABASE_URL.strip().strip("'\"")

if DATABASE_URL.startswith("sqlite"):
    os.makedirs(os.path.dirname(_default_sqlite_path), exist_ok=True)

if DATABASE_URL in {"sqlite://", "sqlite:///:memory:"}:
    from sqlalchemy.pool import StaticPool
    engine = create_engine(DATABASE_URL, pool_pre_ping=True, connect_args={"check_same_thread": False}, poolclass=StaticPool)
else:
    engine = create_engine(DATABASE_URL, pool_pre_ping=True, connect_args={"check_same_thread": False} if DATABASE_URL.startswith("sqlite") else {})
metadata = MetaData()
