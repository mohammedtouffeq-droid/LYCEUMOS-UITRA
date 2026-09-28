"""Production completion: media jobs, billing lifecycle, AI usage, RBAC and notification/sync queues."""
from alembic import op
import sqlalchemy as sa
revision="20260909_160"; down_revision="20260909_150"; branch_labels=None; depends_on=None

def _table_exists(bind, name): return name in sa.inspect(bind).get_table_names()

def upgrade():
    b=op.get_bind(); existing=set(sa.inspect(b).get_table_names())
    if 'media_assets' not in existing:
        op.create_table('media_assets',sa.Column('id',sa.String(),primary_key=True),sa.Column('owner_id',sa.String(),sa.ForeignKey('users.user_id'),nullable=False),sa.Column('source_key',sa.String(),nullable=False),sa.Column('master_key',sa.String()),sa.Column('status',sa.String(),nullable=False,server_default='queued'),sa.Column('mime_type',sa.String()),sa.Column('duration_seconds',sa.Integer()),sa.Column('created_at',sa.String(),nullable=False),sa.Column('updated_at',sa.String(),nullable=False))
    if 'hls_jobs' not in existing:
        op.create_table('hls_jobs',sa.Column('id',sa.String(),primary_key=True),sa.Column('media_id',sa.String(),sa.ForeignKey('media_assets.id'),nullable=False),sa.Column('status',sa.String(),nullable=False,server_default='queued'),sa.Column('output_key',sa.String()),sa.Column('error',sa.Text()),sa.Column('created_at',sa.String(),nullable=False),sa.Column('updated_at',sa.String(),nullable=False),sa.UniqueConstraint('media_id',name='uq_hls_media'))
    if 'refund_requests' not in existing:
        op.create_table('refund_requests',sa.Column('id',sa.String(),primary_key=True),sa.Column('user_id',sa.String(),sa.ForeignKey('users.user_id'),nullable=False),sa.Column('payment_id',sa.Integer(),nullable=False),sa.Column('provider_payment_id',sa.String(),nullable=False),sa.Column('amount_minor',sa.Integer(),nullable=False),sa.Column('currency',sa.String(),nullable=False),sa.Column('reason',sa.String()),sa.Column('status',sa.String(),nullable=False,server_default='requested'),sa.Column('provider_refund_id',sa.String()),sa.Column('created_at',sa.String(),nullable=False),sa.Column('updated_at',sa.String(),nullable=False),sa.UniqueConstraint('provider_payment_id',name='uq_refund_provider_payment'))
    if 'subscription_changes' not in existing:
        op.create_table('subscription_changes',sa.Column('id',sa.Integer(),primary_key=True,autoincrement=True),sa.Column('user_id',sa.String(),sa.ForeignKey('users.user_id'),nullable=False),sa.Column('from_plan',sa.String()),sa.Column('to_plan',sa.String(),nullable=False),sa.Column('change_type',sa.String(),nullable=False),sa.Column('credit_minor',sa.Integer(),nullable=False,server_default='0'),sa.Column('charge_minor',sa.Integer(),nullable=False,server_default='0'),sa.Column('currency',sa.String(),nullable=False),sa.Column('effective_at',sa.String(),nullable=False),sa.Column('created_at',sa.String(),nullable=False))
    if 'ai_usage_events' not in existing:
        op.create_table('ai_usage_events',sa.Column('id',sa.Integer(),primary_key=True,autoincrement=True),sa.Column('user_id',sa.String(),sa.ForeignKey('users.user_id'),nullable=False),sa.Column('input_tokens',sa.Integer(),nullable=False,server_default='0'),sa.Column('output_tokens',sa.Integer(),nullable=False,server_default='0'),sa.Column('created_at',sa.String(),nullable=False)); op.create_index('ix_ai_usage_user_created','ai_usage_events',['user_id','created_at'])
    if 'conversation_chunks' not in existing:
        op.create_table('conversation_chunks',sa.Column('id',sa.Integer(),primary_key=True,autoincrement=True),sa.Column('user_id',sa.String(),sa.ForeignKey('users.user_id'),nullable=False),sa.Column('session_id',sa.String(),nullable=False),sa.Column('chunk_index',sa.Integer(),nullable=False),sa.Column('summary',sa.Text(),nullable=False),sa.Column('created_at',sa.String(),nullable=False),sa.UniqueConstraint('user_id','session_id','chunk_index',name='uq_conversation_chunk'))
    if 'analytics_snapshots' not in existing:
        op.create_table('analytics_snapshots',sa.Column('id',sa.Integer(),primary_key=True,autoincrement=True),sa.Column('scope_type',sa.String(),nullable=False),sa.Column('scope_id',sa.String(),nullable=False),sa.Column('period',sa.String(),nullable=False),sa.Column('payload_json',sa.Text(),nullable=False),sa.Column('created_at',sa.String(),nullable=False),sa.UniqueConstraint('scope_type','scope_id','period',name='uq_analytics_snapshot'))
    if 'rbac_permissions' not in existing:
        op.create_table('rbac_permissions',sa.Column('id',sa.Integer(),primary_key=True,autoincrement=True),sa.Column('role',sa.String(),nullable=False),sa.Column('permission',sa.String(),nullable=False),sa.Column('created_at',sa.String(),nullable=False),sa.UniqueConstraint('role','permission',name='uq_rbac_role_permission'))
    if 'notification_jobs' not in existing:
        op.create_table('notification_jobs',sa.Column('id',sa.String(),primary_key=True),sa.Column('user_id',sa.String(),sa.ForeignKey('users.user_id'),nullable=False),sa.Column('channel',sa.String(),nullable=False),sa.Column('title',sa.String(),nullable=False),sa.Column('body',sa.Text(),nullable=False),sa.Column('payload_json',sa.Text(),nullable=False,server_default='{}'),sa.Column('status',sa.String(),nullable=False,server_default='queued'),sa.Column('attempts',sa.Integer(),nullable=False,server_default='0'),sa.Column('last_error',sa.Text()),sa.Column('created_at',sa.String(),nullable=False),sa.Column('updated_at',sa.String(),nullable=False))
    if 'offline_sync_queue' not in existing:
        op.create_table('offline_sync_queue',sa.Column('id',sa.Integer(),primary_key=True,autoincrement=True),sa.Column('user_id',sa.String(),sa.ForeignKey('users.user_id'),nullable=False),sa.Column('op_id',sa.String(),nullable=False),sa.Column('payload_json',sa.Text(),nullable=False),sa.Column('status',sa.String(),nullable=False,server_default='pending'),sa.Column('attempts',sa.Integer(),nullable=False,server_default='0'),sa.Column('last_error',sa.Text()),sa.Column('created_at',sa.String(),nullable=False),sa.Column('updated_at',sa.String(),nullable=False),sa.UniqueConstraint('user_id','op_id',name='uq_offline_queue_user_op'))

def downgrade():
    for n in ['offline_sync_queue','notification_jobs','rbac_permissions','analytics_snapshots','conversation_chunks','ai_usage_events','subscription_changes','refund_requests','hls_jobs','media_assets']:
        if _table_exists(op.get_bind(), n): op.drop_table(n)
