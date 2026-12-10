from __future__ import annotations
import json, hashlib
from datetime import datetime, timezone
from sqlalchemy import Table, Column, Integer, String, Text, Float, Boolean, ForeignKey, Index, select, insert, update, true
from .core import metadata, engine


def now(): return datetime.now(timezone.utc).isoformat()

def js(v): return json.dumps(v or {}, ensure_ascii=False, sort_keys=True)

timeline_explanations = Table('tier1_timeline_explanations', metadata,
 Column('id',Integer,primary_key=True), Column('user_id',String,ForeignKey('users.user_id'),nullable=False), Column('media_id',String), Column('at_seconds',Float,nullable=False), Column('context_text',Text,nullable=False), Column('target_language',String(16),nullable=False), Column('result_text',Text,nullable=False), Column('created_at',String,nullable=False))
micro_pauses = Table('tier1_micro_pauses', metadata,
 Column('id',Integer,primary_key=True), Column('user_id',String,ForeignKey('users.user_id'),nullable=False), Column('media_id',String), Column('at_seconds',Float,nullable=False), Column('topic',String(255)), Column('question',Text,nullable=False), Column('options_json',Text,nullable=False), Column('status',String(30),nullable=False,server_default='pending'), Column('answer',String(500)), Column('created_at',String,nullable=False))
voice_interactions = Table('tier1_voice_interactions', metadata,
 Column('id',Integer,primary_key=True), Column('user_id',String,ForeignKey('users.user_id'),nullable=False), Column('media_id',String), Column('trigger',String(80),nullable=False), Column('transcript',Text), Column('language',String(16),nullable=False), Column('response_text',Text,nullable=False), Column('created_at',String,nullable=False))
doubt_snapshots = Table('tier1_doubt_snapshots', metadata,
 Column('id',Integer,primary_key=True), Column('user_id',String,ForeignKey('users.user_id'),nullable=False), Column('source_type',String(30),nullable=False), Column('content',Text,nullable=False), Column('title',String(255)), Column('status',String(30),nullable=False,server_default='queued'), Column('answer',Text), Column('created_at',String,nullable=False), Column('completed_at',String))
offline_pods = Table('tier1_offline_pods', metadata,
 Column('id',Integer,primary_key=True), Column('user_id',String,ForeignKey('users.user_id'),nullable=False), Column('chapter_id',String), Column('payload_json',Text,nullable=False), Column('expires_at',String), Column('created_at',String,nullable=False))
diagnostics = Table('tier1_diagnostics', metadata,
 Column('id',Integer,primary_key=True), Column('user_id',String,ForeignKey('users.user_id'),nullable=False), Column('topic',String(255),nullable=False), Column('status',String(30),nullable=False), Column('questions_json',Text,nullable=False), Column('answers_json',Text,nullable=False), Column('next_index',Integer,nullable=False,server_default='0'), Column('score',Float), Column('created_at',String,nullable=False), Column('completed_at',String))
cheat_sheets = Table('tier1_cheat_sheets', metadata,
 Column('id',Integer,primary_key=True), Column('user_id',String,ForeignKey('users.user_id'),nullable=False), Column('title',String(255),nullable=False), Column('content_json',Text,nullable=False), Column('created_at',String,nullable=False))
mindmaps = Table('tier1_mindmaps', metadata,
 Column('id',Integer,primary_key=True), Column('user_id',String,ForeignKey('users.user_id'),nullable=False), Column('root_topic',String(255),nullable=False), Column('graph_json',Text,nullable=False), Column('updated_at',String,nullable=False))
radio_sessions = Table('tier1_radio_sessions', metadata,
 Column('id',Integer,primary_key=True), Column('user_id',String,ForeignKey('users.user_id'),nullable=False), Column('topic',String(255)), Column('cards_json',Text,nullable=False), Column('position',Integer,nullable=False,server_default='0'), Column('active',Boolean,nullable=False,server_default=true()), Column('created_at',String,nullable=False))

reality_checks = Table('tier4_reality_checks', metadata,
 Column('id',Integer,primary_key=True), Column('user_id',String,ForeignKey('users.user_id'),nullable=False),
 Column('topic',String(255),nullable=False), Column('context_json',Text,nullable=False), Column('question',Text,nullable=False),
 Column('expected_evidence_json',Text,nullable=False), Column('status',String(30),nullable=False,server_default='active'),
 Column('answer_text',Text), Column('confidence',Float), Column('score',Float), Column('feedback',Text),
 Column('mastery_signal',Float), Column('created_at',String,nullable=False), Column('completed_at',String))

Index('ix_tier1_timeline_user_time','tier1_timeline_explanations.c.user_id','tier1_timeline_explanations.c.created_at')
Index('ix_tier1_doubt_user_status','tier1_doubt_snapshots.c.user_id','tier1_doubt_snapshots.c.status')
Index('ix_tier1_diag_user_status','tier1_diagnostics.c.user_id','tier1_diagnostics.c.status')
Index('ix_tier1_offline_user','tier1_offline_pods.c.user_id','tier1_offline_pods.c.created_at')


def insert_row(table, values):
    with engine.begin() as c:
        r=c.execute(insert(table).values(**values)); return int(r.inserted_primary_key[0])

def get_row(table, row_id):
    with engine.connect() as c: r=c.execute(select(table).where(table.c.id==row_id)).mappings().first(); return dict(r) if r else None
