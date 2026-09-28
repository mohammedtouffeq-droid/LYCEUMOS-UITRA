"""A-Z product feature state storage."""
from alembic import op
import sqlalchemy as sa

revision = '20260904_80'
down_revision = '20260903_70'
branch_labels = None
depends_on = None

def upgrade():
    bind=op.get_bind(); tables=set(sa.inspect(bind).get_table_names())
    if 'product_feature_state' not in tables:
        op.create_table(
            'product_feature_state',
            sa.Column('id',sa.Integer(),primary_key=True,autoincrement=True),
            sa.Column('user_id',sa.String(),sa.ForeignKey('users.user_id'),nullable=False),
            sa.Column('feature',sa.String(),nullable=False),
            sa.Column('state_json',sa.Text(),nullable=False,server_default='{}'),
            sa.Column('updated_at',sa.String(),nullable=False),
            sa.UniqueConstraint('user_id','feature',name='uq_product_feature_state'),
        )

def downgrade():
    op.drop_table('product_feature_state')
