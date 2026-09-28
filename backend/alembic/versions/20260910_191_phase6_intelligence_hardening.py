"""Phase 6-8 hardening: bookmark references and integrity metadata."""
from alembic import op
import sqlalchemy as sa
revision='20260910_191'; down_revision='20260910_190'; branch_labels=None; depends_on=None

def upgrade():
    b=op.get_bind(); cols={c['name'] for c in sa.inspect(b).get_columns('bookmark_intelligence')}
    for name,col in [('session_id',sa.Column('session_id',sa.String(255))),('content_reference',sa.Column('content_reference',sa.String(500)))]:
        if name not in cols: op.add_column('bookmark_intelligence',col)

def downgrade():
    b=op.get_bind(); cols={c['name'] for c in sa.inspect(b).get_columns('bookmark_intelligence')}
    for name in ['content_reference','session_id']:
        if name in cols: op.drop_column('bookmark_intelligence',name)
