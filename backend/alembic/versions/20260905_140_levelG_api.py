from alembic import op
import sqlalchemy as sa
revision='20260905_140_levelG_api'
down_revision='20260905_130_levelF_personal_ai'
branch_labels=None
depends_on=None

def upgrade():
    bind=op.get_bind(); existing=set(sa.inspect(bind).get_table_names())
    if 'api_keys' not in existing:
        op.create_table('api_keys',sa.Column('key_id',sa.String(),primary_key=True),sa.Column('tenant_id',sa.String(),nullable=False),sa.Column('name',sa.String(),nullable=False),sa.Column('key_hash',sa.String(),nullable=False,unique=True),sa.Column('plan',sa.String(),nullable=False,server_default='free'),sa.Column('revoked',sa.Integer(),nullable=False,server_default='0'),sa.Column('created_by',sa.String(),sa.ForeignKey('users.user_id')),sa.Column('created_at',sa.String(),nullable=False))
    if 'api_usage_events' not in existing:
        if 'api_usage_events' not in existing: op.create_table('api_usage_events',sa.Column('event_id',sa.String(),primary_key=True),sa.Column('key_id',sa.String(),sa.ForeignKey('api_keys.key_id'),nullable=False),sa.Column('tenant_id',sa.String(),nullable=False),sa.Column('request_id',sa.String(),nullable=False),sa.Column('route',sa.String(),nullable=False),sa.Column('prompt_tokens',sa.Integer(),nullable=False),sa.Column('completion_tokens',sa.Integer(),nullable=False),sa.Column('latency_ms',sa.String(),nullable=False),sa.Column('status',sa.String(),nullable=False),sa.Column('session_id',sa.String()),sa.Column('created_at',sa.String(),nullable=False))
    if 'api_sessions' not in existing:
        if 'api_sessions' not in existing: op.create_table('api_sessions',sa.Column('id',sa.Integer(),primary_key=True,autoincrement=True),sa.Column('session_id',sa.String(),nullable=False),sa.Column('tenant_id',sa.String(),nullable=False),sa.Column('key_id',sa.String()),sa.Column('route',sa.String()),sa.Column('summary_json',sa.Text()),sa.Column('created_at',sa.String(),nullable=False))
    if 'api_webhook_jobs' not in existing:
        if 'api_webhook_jobs' not in existing: op.create_table('api_webhook_jobs',sa.Column('job_id',sa.String(),primary_key=True),sa.Column('tenant_id',sa.String(),nullable=False),sa.Column('webhook_url',sa.String(),nullable=False),sa.Column('status',sa.String(),nullable=False,server_default='queued'),sa.Column('created_at',sa.String(),nullable=False))

def downgrade():
    for name in ('api_webhook_jobs','api_sessions','api_usage_events','api_keys'):
        try: op.drop_table(name)
        except Exception: pass
