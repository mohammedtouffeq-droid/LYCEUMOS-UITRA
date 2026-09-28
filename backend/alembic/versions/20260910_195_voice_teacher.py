"""Premium multilingual voice teacher preferences."""
from alembic import op
import sqlalchemy as sa
from sqlalchemy import inspect

revision='20260910_195'
down_revision='20260910_194'
branch_labels=None
depends_on=None

_COLUMNS = [
 ('preferred_voice', sa.String(64)),
 ('voice_speed', sa.Float()),
 ('voice_pitch', sa.Float()),
 ('voice_style_intensity', sa.Float()),
 ('voice_auto_persona', sa.Integer(), '1'),
]

def upgrade():
    bind=op.get_bind(); insp=inspect(bind)
    existing={c['name'] for c in insp.get_columns('profiles')}
    for item in _COLUMNS:
        name, typ, *default = item
        if name not in existing:
            op.add_column('profiles', sa.Column(name, typ, nullable=True, server_default=default[0] if default else None))

def downgrade():
    bind=op.get_bind(); insp=inspect(bind)
    existing={c['name'] for c in insp.get_columns('profiles')}
    for name, _typ, *_ in reversed(_COLUMNS):
        if name in existing:
            op.drop_column('profiles', name)
