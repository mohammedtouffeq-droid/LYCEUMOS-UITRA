from __future__ import annotations
import json
from datetime import datetime, timezone
from sqlalchemy import Table, Column, Integer, String, Text, Float, Boolean, ForeignKey, Index, select, insert, update
from .core import metadata, engine


def tier34_now() -> str:
    return datetime.now(timezone.utc).isoformat()


def tier34_insert(table, values: dict) -> int:
    with engine.begin() as c:
        r = c.execute(insert(table).values(**values))
        return int(r.inserted_primary_key[0])


def tier34_get(table, row_id: int):
    with engine.connect() as c:
        r = c.execute(select(table).where(table.c.id == row_id)).mappings().first()
        return dict(r) if r else None


def tier34_update(table, row_id: int, **values):
    with engine.begin() as c:
        c.execute(update(table).where(table.c.id == row_id).values(**values))

micro_goal_sessions = Table('tier4_micro_goal_sessions', metadata,
    Column('id', Integer, primary_key=True),
    Column('user_id', String, ForeignKey('users.user_id'), nullable=False),
    Column('planned_minutes', Integer, nullable=False),
    Column('focused_seconds', Integer, nullable=False, server_default='0'),
    Column('distraction_seconds', Integer, nullable=False, server_default='0'),
    Column('rewarded_blocks', Integer, nullable=False, server_default='0'),
    Column('reward_points', Integer, nullable=False, server_default='0'),
    Column('milestones_json', Text, nullable=False, server_default='[]'),
    Column('status', String(30), nullable=False, server_default='active'),
    Column('started_at', String, nullable=False),
    Column('updated_at', String, nullable=False),
    Column('completed_at', String),
)

micro_goal_awards = Table('tier4_micro_goal_awards', metadata,
    Column('id', Integer, primary_key=True),
    Column('session_id', Integer, ForeignKey('tier4_micro_goal_sessions.id'), nullable=False),
    Column('user_id', String, ForeignKey('users.user_id'), nullable=False),
    Column('block_number', Integer, nullable=False),
    Column('xp_awarded', Integer, nullable=False),
    Column('created_at', String, nullable=False),
)

micro_goal_unlocks = Table('tier4_micro_goal_unlocks', metadata,
    Column('id', Integer, primary_key=True),
    Column('user_id', String, ForeignKey('users.user_id'), nullable=False),
    Column('reward_code', String(100), nullable=False),
    Column('reward_type', String(40), nullable=False),
    Column('label', String(255), nullable=False),
    Column('metadata_json', Text, nullable=False),
    Column('unlocked_at', String, nullable=False),
)

voice_visual_sessions = Table('tier4_voice_visual_sessions', metadata,
    Column('id', Integer, primary_key=True),
    Column('user_id', String, ForeignKey('users.user_id'), nullable=False),
    Column('title', String(255), nullable=False),
    Column('language', String(32), nullable=False, server_default='en'),
    Column('scene_json', Text, nullable=False),
    Column('command_history_json', Text, nullable=False, server_default='[]'),
    Column('status', String(30), nullable=False, server_default='active'),
    Column('created_at', String, nullable=False),
    Column('updated_at', String, nullable=False),
)

Index('ix_tier4_micro_goal_user_status', micro_goal_sessions.c.user_id, micro_goal_sessions.c.status)
Index('ix_tier4_micro_award_session_block', micro_goal_awards.c.session_id, micro_goal_awards.c.block_number, unique=True)
Index('ix_tier4_micro_unlock_user', micro_goal_unlocks.c.user_id, micro_goal_unlocks.c.reward_code, unique=True)
Index('ix_tier4_voice_visual_user', voice_visual_sessions.c.user_id, voice_visual_sessions.c.updated_at)
