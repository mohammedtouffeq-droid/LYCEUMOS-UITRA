"""Phase 3-5 schema parity: missing privacy artifact index from baseline deployments."""
from alembic import op
import sqlalchemy as sa
revision='20260910_181'
down_revision='20260910_180'
branch_labels=None
depends_on=None

def upgrade():
    b=op.get_bind()
    if 'privacy_artifacts' in set(sa.inspect(b).get_table_names()):
        names={x['name'] for x in sa.inspect(b).get_indexes('privacy_artifacts')}
        if 'ix_privacy_artifacts_user' not in names:
            op.create_index('ix_privacy_artifacts_user','privacy_artifacts',['user_id','created_at'])

def downgrade():
    try: op.drop_index('ix_privacy_artifacts_user', table_name='privacy_artifacts')
    except Exception: pass
