from __future__ import annotations
import json
from datetime import datetime, timezone
from sqlalchemy import Table, Column, Integer, String, Text, Float, Boolean, ForeignKey, Index, select, insert, update, true
from .core import metadata, engine

def tier23_now(): return datetime.now(timezone.utc).isoformat()
def tier23_js(v): return json.dumps(v if v is not None else {}, ensure_ascii=False, sort_keys=True)
def tier23_insert_row(table, values):
    with engine.begin() as c:
        r=c.execute(insert(table).values(**values)); return int(r.inserted_primary_key[0])
def tier23_get_row(table, row_id):
    with engine.connect() as c:
        r=c.execute(select(table).where(table.c.id==row_id)).mappings().first()
        return dict(r) if r else None

micro_pause_events=Table('tier23_micro_pause_events',metadata,
 Column('id',Integer,primary_key=True),Column('user_id',String,ForeignKey('users.user_id'),nullable=False),Column('media_id',String),Column('at_seconds',Float,nullable=False),Column('topic',String(255)),Column('complexity',Float,nullable=False),Column('question',Text,nullable=False),Column('status',String(30),nullable=False,server_default='pending'),Column('created_at',String,nullable=False))
playground_artifacts=Table('tier23_playground_artifacts',metadata,
 Column('id',Integer,primary_key=True),Column('user_id',String,ForeignKey('users.user_id'),nullable=False),Column('kind',String(20),nullable=False),Column('title',String(255)),Column('source_text',Text,nullable=False),Column('language',String(40)),Column('artifact_json',Text,nullable=False),Column('created_at',String,nullable=False))
debate_sessions=Table('tier23_debate_sessions',metadata,
 Column('id',Integer,primary_key=True),Column('user_id',String,ForeignKey('users.user_id'),nullable=False),Column('topic',String(255),nullable=False),Column('side',String(20),nullable=False),Column('status',String(30),nullable=False),Column('turns_json',Text,nullable=False),Column('created_at',String,nullable=False),Column('updated_at',String,nullable=False))
reverse_pomodoros=Table('tier23_reverse_pomodoros',metadata,
 Column('id',Integer,primary_key=True),Column('user_id',String,ForeignKey('users.user_id'),nullable=False),Column('planned_minutes',Integer,nullable=False),Column('remaining_seconds',Integer,nullable=False),Column('points',Integer,nullable=False),Column('status',String(30),nullable=False),Column('started_at',String),Column('updated_at',String,nullable=False))
ghost_duels=Table('tier23_ghost_duels',metadata,
 Column('id',Integer,primary_key=True),Column('owner_id',String,ForeignKey('users.user_id'),nullable=False),Column('friend_id',String,ForeignKey('users.user_id')),Column('topic',String(255),nullable=False),Column('attempt_snapshot_json',Text,nullable=False),Column('status',String(30),nullable=False,server_default='active'),Column('created_at',String,nullable=False))
sr_widgets=Table('tier23_sr_widgets',metadata,
 Column('id',Integer,primary_key=True),Column('user_id',String,ForeignKey('users.user_id'),nullable=False),Column('item_id',String(255),nullable=False),Column('prompt',Text,nullable=False),Column('answer',Text,nullable=False),Column('due_at',String,nullable=False),Column('enabled',Boolean,nullable=False,server_default=true()),Column('created_at',String,nullable=False))
comic_jobs=Table('tier23_comic_jobs',metadata,
 Column('id',Integer,primary_key=True),Column('user_id',String,ForeignKey('users.user_id'),nullable=False),Column('topic',String(255),nullable=False),Column('attempts',Integer,nullable=False,server_default='0'),Column('prompt_json',Text,nullable=False),Column('status',String(30),nullable=False),Column('artifact_url',String(500)),Column('created_at',String,nullable=False),Column('completed_at',String))
confusion_events=Table('tier23_confusion_events',metadata,
 Column('id',Integer,primary_key=True),Column('user_id',String,ForeignKey('users.user_id'),nullable=False),Column('signal_json',Text,nullable=False),Column('score',Float,nullable=False),Column('action',String(80),nullable=False),Column('created_at',String,nullable=False))
whisper_sessions=Table('tier23_whisper_sessions',metadata,
 Column('id',Integer,primary_key=True),Column('user_id',String,ForeignKey('users.user_id'),nullable=False),Column('detected',Boolean,nullable=False),Column('confidence',Float,nullable=False),Column('target_speed',Float,nullable=False),Column('target_gain_db',Float,nullable=False),Column('target_style',String(40),nullable=False),Column('created_at',String,nullable=False),Column('ended_at',String))

Index('ix_tier23_micro_pause_user_time', micro_pause_events.c.user_id, micro_pause_events.c.created_at)
Index('ix_tier23_debate_user_status', debate_sessions.c.user_id, debate_sessions.c.status)
Index('ix_tier23_ghost_owner', ghost_duels.c.owner_id, ghost_duels.c.created_at)
Index('ix_tier23_widget_user_due', sr_widgets.c.user_id, sr_widgets.c.due_at)
Index('ix_tier23_confusion_user_time', confusion_events.c.user_id, confusion_events.c.created_at)
