from __future__ import annotations
import json
from datetime import datetime, timezone
from sqlalchemy import Table, Column, Integer, String, Text, Float, ForeignKey, Index, select, insert, update
from .core import metadata, engine

camera_canvas_sessions = Table(
    'camera_canvas_sessions', metadata,
    Column('id', Integer, primary_key=True),
    Column('user_id', String, ForeignKey('users.user_id'), nullable=False),
    Column('title', String(255), nullable=False, server_default='Camera Canvas'),
    Column('source_filename', String(255)),
    Column('scene_json', Text, nullable=False),
    Column('history_json', Text, nullable=False, server_default='[]'),
    Column('status', String(30), nullable=False, server_default='ready'),
    Column('confidence', Float, nullable=False, server_default='0'),
    Column('created_at', String, nullable=False),
    Column('updated_at', String, nullable=False),
)
Index('ix_camera_canvas_user_updated', camera_canvas_sessions.c.user_id, camera_canvas_sessions.c.updated_at)

def canvas_now() -> str:
    return datetime.now(timezone.utc).isoformat()

def insert_session(values: dict) -> int:
    with engine.begin() as c:
        r = c.execute(insert(camera_canvas_sessions).values(**values))
        return int(r.inserted_primary_key[0])

def get_session(session_id: int) -> dict | None:
    with engine.connect() as c:
        r = c.execute(select(camera_canvas_sessions).where(camera_canvas_sessions.c.id == session_id)).mappings().first()
        return dict(r) if r else None

def update_session(session_id: int, **values) -> None:
    values['updated_at'] = canvas_now()
    with engine.begin() as c:
        c.execute(update(camera_canvas_sessions).where(camera_canvas_sessions.c.id == session_id).values(**values))
