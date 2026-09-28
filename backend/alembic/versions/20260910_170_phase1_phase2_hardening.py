"""Phase 1+2: retries, DLQ, privacy artifacts and hardened audit/session metadata."""
from alembic import op
import sqlalchemy as sa
revision='20260910_170'
down_revision='20260909_160'
branch_labels=None
depends_on=None

def upgrade():
    b=op.get_bind(); existing=set(sa.inspect(b).get_table_names())
    if 'idempotency_keys' not in existing:
        op.create_table('idempotency_keys',sa.Column('key',sa.String(180),primary_key=True),sa.Column('scope',sa.String(120),primary_key=True),sa.Column('request_hash',sa.String(128),nullable=False),sa.Column('status',sa.String(30),nullable=False,server_default='processing'),sa.Column('response_json',sa.Text),sa.Column('status_code',sa.Integer),sa.Column('created_at',sa.String(),nullable=False),sa.Column('updated_at',sa.String(),nullable=False),sa.Column('expires_at',sa.String(),nullable=False))
    if 'dead_letter_jobs' not in existing:
        op.create_table('dead_letter_jobs',sa.Column('id',sa.String(80),primary_key=True),sa.Column('queue',sa.String(100),nullable=False),sa.Column('job_type',sa.String(120),nullable=False),sa.Column('payload_json',sa.Text,nullable=False),sa.Column('attempts',sa.Integer,nullable=False,server_default='0'),sa.Column('max_attempts',sa.Integer,nullable=False,server_default='5'),sa.Column('status',sa.String(30),nullable=False,server_default='dead'),sa.Column('last_error',sa.Text),sa.Column('available_at',sa.String()),sa.Column('created_at',sa.String(),nullable=False),sa.Column('updated_at',sa.String(),nullable=False),sa.Column('failed_at',sa.String(),nullable=False),sa.Column('replayed_at',sa.String()),sa.Column('replay_count',sa.Integer,nullable=False,server_default='0'))
    if 'privacy_artifacts' not in existing:
        op.create_table('privacy_artifacts',sa.Column('id',sa.String(80),primary_key=True),sa.Column('user_id',sa.String(),sa.ForeignKey('users.user_id'),nullable=False),sa.Column('kind',sa.String(30),nullable=False),sa.Column('status',sa.String(30),nullable=False),sa.Column('payload_json',sa.Text,nullable=False),sa.Column('content_hash',sa.String(64),nullable=False),sa.Column('created_at',sa.String(),nullable=False),sa.Column('expires_at',sa.String(),nullable=False))
        op.create_index('ix_privacy_artifacts_user','privacy_artifacts',['user_id','created_at'])
    if 'security_sessions' in existing:
        cols={c['name'] for c in sa.inspect(b).get_columns('security_sessions')}
        if 'expires_at' not in cols: op.add_column('security_sessions',sa.Column('expires_at',sa.String()))
        if 'device_name' not in cols: op.add_column('security_sessions',sa.Column('device_name',sa.String()))
        if 'device_type' not in cols: op.add_column('security_sessions',sa.Column('device_type',sa.String()))
        if 'browser' not in cols: op.add_column('security_sessions',sa.Column('browser',sa.String()))
        if 'os' not in cols: op.add_column('security_sessions',sa.Column('os',sa.String()))
    if 'platform_audit' in existing:
        cols={c['name'] for c in sa.inspect(b).get_columns('platform_audit')}
        if 'request_id' not in cols: op.add_column('platform_audit',sa.Column('request_id',sa.String()))
        if 'ip' not in cols: op.add_column('platform_audit',sa.Column('ip',sa.String()))
        if 'user_agent' not in cols: op.add_column('platform_audit',sa.Column('user_agent',sa.Text()))
        if 'before_json' not in cols: op.add_column('platform_audit',sa.Column('before_json',sa.Text()))
        if 'after_json' not in cols: op.add_column('platform_audit',sa.Column('after_json',sa.Text()))
        if 'actor_subject' not in cols: op.add_column('platform_audit',sa.Column('actor_subject',sa.String(64)))
        if 'hash' not in cols: op.add_column('platform_audit',sa.Column('hash',sa.String(64)))
    # Append-only audit enforcement.
    dialect=b.dialect.name
    if dialect == 'sqlite':
        op.execute("CREATE TRIGGER IF NOT EXISTS platform_audit_no_update BEFORE UPDATE ON platform_audit BEGIN SELECT RAISE(ABORT, 'platform_audit is append-only'); END")
        op.execute("CREATE TRIGGER IF NOT EXISTS platform_audit_no_delete BEFORE DELETE ON platform_audit BEGIN SELECT RAISE(ABORT, 'platform_audit is append-only'); END")
    elif dialect == 'postgresql':
        op.execute("CREATE OR REPLACE FUNCTION lyceum_audit_append_only() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'platform_audit is append-only'; END; $$")
        op.execute("DROP TRIGGER IF EXISTS platform_audit_no_update ON platform_audit")
        op.execute("DROP TRIGGER IF EXISTS platform_audit_no_delete ON platform_audit")
        op.execute("CREATE TRIGGER platform_audit_no_update BEFORE UPDATE ON platform_audit FOR EACH ROW EXECUTE FUNCTION lyceum_audit_append_only()")
        op.execute("CREATE TRIGGER platform_audit_no_delete BEFORE DELETE ON platform_audit FOR EACH ROW EXECUTE FUNCTION lyceum_audit_append_only()")

def downgrade():
    b=op.get_bind(); existing=set(sa.inspect(b).get_table_names())
    if 'privacy_artifacts' in existing: op.drop_table('privacy_artifacts')
    if 'dead_letter_jobs' in existing: op.drop_table('dead_letter_jobs')
    if 'idempotency_keys' in existing: op.drop_table('idempotency_keys')
