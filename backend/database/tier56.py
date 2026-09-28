from __future__ import annotations
from datetime import datetime, timezone
from sqlalchemy import Table, Column, Integer, String, Text, Float, ForeignKey, Index, Boolean
from .core import metadata

def tier56_now() -> str:
    return datetime.now(timezone.utc).isoformat()

contextual_audio_sessions = Table('tier5_contextual_audio_sessions', metadata,
    Column('id', Integer, primary_key=True),
    Column('user_id', String, ForeignKey('users.user_id'), nullable=False),
    Column('media_id', String, nullable=False),
    Column('target_language', String(32), nullable=False),
    Column('locale', String(32)),
    Column('region', String(64), nullable=False, server_default='india'),
    Column('style', String(64), nullable=False, server_default='natural-code-switching'),
    Column('source_title', String(255)),
    Column('status', String(30), nullable=False, server_default='active'),
    Column('created_at', String, nullable=False),
    Column('updated_at', String, nullable=False),
)

contextual_audio_events = Table('tier5_contextual_audio_events', metadata,
    Column('id', Integer, primary_key=True),
    Column('session_id', Integer, ForeignKey('tier5_contextual_audio_sessions.id'), nullable=False),
    Column('user_id', String, ForeignKey('users.user_id'), nullable=False),
    Column('at_seconds', Float, nullable=False),
    Column('source_text', Text, nullable=False),
    Column('overlay_text', Text, nullable=False),
    Column('technical_terms_json', Text, nullable=False, server_default='[]'),
    Column('local_analogy', Text),
    Column('provider', String(40), nullable=False),
    Column('verification_json', Text, nullable=False, server_default='{}'),
    Column('created_at', String, nullable=False),
)

exam_sprint_sessions = Table('tier6_exam_sprint_sessions', metadata,
    Column('id', Integer, primary_key=True),
    Column('user_id', String, ForeignKey('users.user_id'), nullable=False),
    Column('course_id', Integer, ForeignKey('courses.id')),
    Column('title', String(255), nullable=False),
    Column('exam_at', String),
    Column('available_minutes', Integer, nullable=False),
    Column('requested_minutes', Integer),
    Column('syllabus_json', Text, nullable=False, server_default='[]'),
    Column('exam_pattern_json', Text, nullable=False, server_default='{}'),
    Column('evidence_json', Text, nullable=False, server_default='[]'),
    Column('plan_json', Text, nullable=False, server_default='[]'),
    Column('status', String(30), nullable=False, server_default='active'),
    Column('created_at', String, nullable=False),
    Column('updated_at', String, nullable=False),
    Column('completed_at', String),
)

exam_sprint_tasks = Table('tier6_exam_sprint_tasks', metadata,
    Column('id', Integer, primary_key=True),
    Column('session_id', Integer, ForeignKey('tier6_exam_sprint_sessions.id'), nullable=False),
    Column('position', Integer, nullable=False),
    Column('start_offset_min', Integer, nullable=False),
    Column('duration_min', Integer, nullable=False),
    Column('kind', String(40), nullable=False),
    Column('topic', String(255), nullable=False),
    Column('reason', Text, nullable=False),
    Column('evidence_json', Text, nullable=False, server_default='[]'),
    Column('priority_score', Float, nullable=False),
    Column('status', String(30), nullable=False, server_default='pending'),
    Column('completed_at', String),
)

Index('ix_tier5_audio_user_media', contextual_audio_sessions.c.user_id, contextual_audio_sessions.c.media_id)
Index('ix_tier5_audio_events_session_time', contextual_audio_events.c.session_id, contextual_audio_events.c.at_seconds)
Index('ix_tier6_sprint_user_status', exam_sprint_sessions.c.user_id, exam_sprint_sessions.c.status)
Index('ix_tier6_sprint_task_session_pos', exam_sprint_tasks.c.session_id, exam_sprint_tasks.c.position, unique=True)
