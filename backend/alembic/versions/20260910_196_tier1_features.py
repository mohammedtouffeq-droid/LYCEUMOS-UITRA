"""Tier 1 learning, retention, voice interaction and offline resilience."""
from alembic import op
import sqlalchemy as sa
from sqlalchemy import inspect
revision='20260910_196'; down_revision='20260910_195'; branch_labels=None; depends_on=None

def _table(name, cols, indexes=()):
    b=op.get_bind(); ins=inspect(b)
    if name not in ins.get_table_names(): op.create_table(name,*cols)
    ins=inspect(b); existing={x['name'] for x in ins.get_indexes(name)}
    for idx,cols_,unique in indexes:
        if idx not in existing: op.create_index(idx,name,cols_,unique=unique)

def upgrade():
    fk=lambda: sa.String()
    _table('tier1_timeline_explanations',[sa.Column('id',sa.Integer(),primary_key=True),sa.Column('user_id',sa.String(),sa.ForeignKey('users.user_id'),nullable=False),sa.Column('media_id',sa.String()),sa.Column('at_seconds',sa.Float(),nullable=False),sa.Column('context_text',sa.Text(),nullable=False),sa.Column('target_language',sa.String(16),nullable=False),sa.Column('result_text',sa.Text(),nullable=False),sa.Column('created_at',sa.String(),nullable=False)],[('ix_tier1_timeline_user_time',['user_id','created_at'],False)])
    _table('tier1_micro_pauses',[sa.Column('id',sa.Integer(),primary_key=True),sa.Column('user_id',sa.String(),sa.ForeignKey('users.user_id'),nullable=False),sa.Column('media_id',sa.String()),sa.Column('at_seconds',sa.Float(),nullable=False),sa.Column('topic',sa.String(255)),sa.Column('question',sa.Text(),nullable=False),sa.Column('options_json',sa.Text(),nullable=False),sa.Column('status',sa.String(30),nullable=False,server_default='pending'),sa.Column('answer',sa.String(500)),sa.Column('created_at',sa.String(),nullable=False)])
    _table('tier1_voice_interactions',[sa.Column('id',sa.Integer(),primary_key=True),sa.Column('user_id',sa.String(),sa.ForeignKey('users.user_id'),nullable=False),sa.Column('media_id',sa.String()),sa.Column('trigger',sa.String(80),nullable=False),sa.Column('transcript',sa.Text()),sa.Column('language',sa.String(16),nullable=False),sa.Column('response_text',sa.Text(),nullable=False),sa.Column('created_at',sa.String(),nullable=False)])
    _table('tier1_doubt_snapshots',[sa.Column('id',sa.Integer(),primary_key=True),sa.Column('user_id',sa.String(),sa.ForeignKey('users.user_id'),nullable=False),sa.Column('source_type',sa.String(30),nullable=False),sa.Column('content',sa.Text(),nullable=False),sa.Column('title',sa.String(255)),sa.Column('status',sa.String(30),nullable=False,server_default='queued'),sa.Column('answer',sa.Text()),sa.Column('created_at',sa.String(),nullable=False),sa.Column('completed_at',sa.String())],[('ix_tier1_doubt_user_status',['user_id','status'],False)])
    _table('tier1_offline_pods',[sa.Column('id',sa.Integer(),primary_key=True),sa.Column('user_id',sa.String(),sa.ForeignKey('users.user_id'),nullable=False),sa.Column('chapter_id',sa.String()),sa.Column('payload_json',sa.Text(),nullable=False),sa.Column('expires_at',sa.String()),sa.Column('created_at',sa.String(),nullable=False)],[('ix_tier1_offline_user',['user_id','created_at'],False)])
    _table('tier1_diagnostics',[sa.Column('id',sa.Integer(),primary_key=True),sa.Column('user_id',sa.String(),sa.ForeignKey('users.user_id'),nullable=False),sa.Column('topic',sa.String(255),nullable=False),sa.Column('status',sa.String(30),nullable=False),sa.Column('questions_json',sa.Text(),nullable=False),sa.Column('answers_json',sa.Text(),nullable=False),sa.Column('next_index',sa.Integer(),nullable=False,server_default='0'),sa.Column('score',sa.Float()),sa.Column('created_at',sa.String(),nullable=False),sa.Column('completed_at',sa.String())],[('ix_tier1_diag_user_status',['user_id','status'],False)])
    _table('tier1_cheat_sheets',[sa.Column('id',sa.Integer(),primary_key=True),sa.Column('user_id',sa.String(),sa.ForeignKey('users.user_id'),nullable=False),sa.Column('title',sa.String(255),nullable=False),sa.Column('content_json',sa.Text(),nullable=False),sa.Column('created_at',sa.String(),nullable=False)])
    _table('tier1_mindmaps',[sa.Column('id',sa.Integer(),primary_key=True),sa.Column('user_id',sa.String(),sa.ForeignKey('users.user_id'),nullable=False),sa.Column('root_topic',sa.String(255),nullable=False),sa.Column('graph_json',sa.Text(),nullable=False),sa.Column('updated_at',sa.String(),nullable=False)])
    _table('tier1_radio_sessions',[sa.Column('id',sa.Integer(),primary_key=True),sa.Column('user_id',sa.String(),sa.ForeignKey('users.user_id'),nullable=False),sa.Column('topic',sa.String(255)),sa.Column('cards_json',sa.Text(),nullable=False),sa.Column('position',sa.Integer(),nullable=False,server_default='0'),sa.Column('active',sa.Boolean(),nullable=False,server_default=sa.true()),sa.Column('created_at',sa.String(),nullable=False)])

def downgrade():
    b=op.get_bind(); ins=inspect(b)
    for name in ['tier1_radio_sessions','tier1_mindmaps','tier1_cheat_sheets','tier1_diagnostics','tier1_offline_pods','tier1_doubt_snapshots','tier1_voice_interactions','tier1_micro_pauses','tier1_timeline_explanations']:
        if name in ins.get_table_names(): op.drop_table(name)
