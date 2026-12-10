"""Phase 9-12 reporting, cohorts, observability, feature flags."""
from alembic import op
import sqlalchemy as sa
revision='20260910_193'
down_revision='20260910_192'
branch_labels=None
depends_on=None

def _table(bind, insp, name, cols, indexes=()):
    if name not in insp.get_table_names(): op.create_table(name,*cols)
    insp=sa.inspect(bind)
    existing={x['name'] for x in insp.get_indexes(name)}
    for idx,cols_,unique in indexes:
        if idx not in existing: op.create_index(idx,name,cols_,unique=unique)

def upgrade():
    b=op.get_bind(); insp=sa.inspect(b)
    _table(b,insp,'report_jobs',[
        sa.Column('id',sa.Integer(),primary_key=True),sa.Column('user_id',sa.String(),sa.ForeignKey('users.user_id'),nullable=False),sa.Column('report_type',sa.String(40),nullable=False),sa.Column('subject_id',sa.String()),sa.Column('status',sa.String(30),nullable=False,server_default='queued'),sa.Column('storage_key',sa.String(500)),sa.Column('sha256',sa.String(64)),sa.Column('expires_at',sa.String()),sa.Column('created_at',sa.String(),nullable=False),sa.Column('completed_at',sa.String()),sa.Column('error',sa.Text())], [('ix_report_jobs_user_status',['user_id','status'],False)])
    _table(b,sa.inspect(b),'report_access',[
        sa.Column('id',sa.Integer(),primary_key=True),sa.Column('report_id',sa.Integer(),sa.ForeignKey('report_jobs.id'),nullable=False),sa.Column('token_hash',sa.String(64),nullable=False),sa.Column('expires_at',sa.String(),nullable=False),sa.Column('used_at',sa.String()),sa.Column('created_at',sa.String(),nullable=False)], [('ix_report_access_token',['token_hash'],False)])
    _table(b,sa.inspect(b),'cohorts',[
        sa.Column('id',sa.Integer(),primary_key=True),sa.Column('name',sa.String(160),nullable=False),sa.Column('description',sa.Text()),sa.Column('rules_json',sa.Text(),nullable=False,server_default='[]'),sa.Column('status',sa.String(30),nullable=False,server_default='active'),sa.Column('created_by',sa.String(),sa.ForeignKey('users.user_id'),nullable=False),sa.Column('created_at',sa.String(),nullable=False),sa.Column('updated_at',sa.String(),nullable=False)])
    _table(b,sa.inspect(b),'cohort_members',[
        sa.Column('id',sa.Integer(),primary_key=True),sa.Column('cohort_id',sa.Integer(),sa.ForeignKey('cohorts.id'),nullable=False),sa.Column('user_id',sa.String(),sa.ForeignKey('users.user_id'),nullable=False),sa.Column('matched_at',sa.String(),nullable=False),sa.Column('evaluation_hash',sa.String(64),nullable=False)], [('ix_cohort_members_cohort_user',['cohort_id','user_id'],True)])
    _table(b,sa.inspect(b),'cohort_actions',[
        sa.Column('id',sa.Integer(),primary_key=True),sa.Column('cohort_id',sa.Integer(),sa.ForeignKey('cohorts.id'),nullable=False),sa.Column('action_type',sa.String(60),nullable=False),sa.Column('config_json',sa.Text(),nullable=False,server_default='{}'),sa.Column('enabled',sa.Boolean(),nullable=False,server_default=sa.true()),sa.Column('created_at',sa.String(),nullable=False)])
    _table(b,sa.inspect(b),'feature_flags',[
        sa.Column('id',sa.Integer(),primary_key=True),sa.Column('key',sa.String(120),unique=True,nullable=False),sa.Column('description',sa.Text()),sa.Column('enabled',sa.Boolean(),nullable=False,server_default=sa.false()),sa.Column('environment',sa.String(40),nullable=False,server_default='all'),sa.Column('percentage',sa.Float(),nullable=False,server_default='0'),sa.Column('rules_json',sa.Text(),nullable=False,server_default='[]'),sa.Column('cohort_ids_json',sa.Text(),nullable=False,server_default='[]'),sa.Column('starts_at',sa.String()),sa.Column('ends_at',sa.String()),sa.Column('kill_switch',sa.Boolean(),nullable=False,server_default=sa.false()),sa.Column('fallback_key',sa.String(120)),sa.Column('created_by',sa.String(),sa.ForeignKey('users.user_id')),sa.Column('created_at',sa.String(),nullable=False),sa.Column('updated_at',sa.String(),nullable=False)])
    _table(b,sa.inspect(b),'flag_evaluations',[
        sa.Column('id',sa.Integer(),primary_key=True),sa.Column('flag_key',sa.String(120),nullable=False),sa.Column('user_id',sa.String(),sa.ForeignKey('users.user_id')),sa.Column('result',sa.Boolean(),nullable=False),sa.Column('reason',sa.String(120),nullable=False),sa.Column('created_at',sa.String(),nullable=False)], [('ix_flag_eval_key_time',['flag_key','created_at'],False)])
    _table(b,sa.inspect(b),'telemetry_events',[
        sa.Column('id',sa.Integer(),primary_key=True),sa.Column('metric',sa.String(120),nullable=False),sa.Column('value',sa.Float(),nullable=False),sa.Column('labels_json',sa.Text(),nullable=False,server_default='{}'),sa.Column('created_at',sa.String(),nullable=False)], [('ix_telemetry_metric_time',['metric','created_at'],False)])

def downgrade():
    b=op.get_bind(); insp=sa.inspect(b)
    for name in ['telemetry_events','flag_evaluations','feature_flags','cohort_actions','cohort_members','cohorts','report_access','report_jobs']:
        if name in insp.get_table_names(): op.drop_table(name)
