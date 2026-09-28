"""Phase 7 fingerprint persistence and SMS delivery lifecycle."""
from alembic import op
import sqlalchemy as sa
revision='20260910_192'
down_revision='20260910_191'
branch_labels=None
depends_on=None

def upgrade():
    b=op.get_bind(); insp=sa.inspect(b); names=set(insp.get_table_names())
    if 'submission_fingerprints' not in names:
        op.create_table('submission_fingerprints',
            sa.Column('id',sa.Integer(),primary_key=True),
            sa.Column('submission_id',sa.Integer(),sa.ForeignKey('assignment_submissions.id'),nullable=False),
            sa.Column('normalized_sha256',sa.String(64),nullable=False),
            sa.Column('fingerprint',sa.Text(),nullable=False,server_default='[]'),
            sa.Column('token_count',sa.Integer(),nullable=False,server_default='0'),
            sa.Column('created_at',sa.String(),nullable=False),
        )
        op.create_index('ix_submission_fingerprint_submission','submission_fingerprints',['submission_id','created_at'])

def downgrade():
    b=op.get_bind(); insp=sa.inspect(b); names=set(insp.get_table_names())
    if 'submission_fingerprints' in names:
        try: op.drop_index('ix_submission_fingerprint_submission',table_name='submission_fingerprints')
        except Exception: pass
        op.drop_table('submission_fingerprints')
