"""Level 5 deterministic verification audit storage.
Revision ID: 20260905_120_level5_verification
Revises: 20260905_110_level4_memory
"""
from alembic import op
import sqlalchemy as sa
revision='20260905_120_level5_verification'
down_revision='20260905_110'
branch_labels=None
depends_on=None

def upgrade():
    if "verification_runs" in sa.inspect(op.get_bind()).get_table_names(): return
    op.create_table('verification_runs',
        sa.Column('id',sa.Integer(),primary_key=True,autoincrement=True),
        sa.Column('student_id',sa.String(),sa.ForeignKey('users.user_id'),nullable=False),
        sa.Column('domain',sa.String(),nullable=False),
        sa.Column('input_hash',sa.String(),nullable=False),
        sa.Column('status',sa.String(),nullable=False),
        sa.Column('verified',sa.Integer(),nullable=False),
        sa.Column('result_json',sa.Text()),
        sa.Column('created_at',sa.String(),nullable=False),
    )

def downgrade():
    if 'verification_runs' in sa.inspect(op.get_bind()).get_table_names(): op.drop_table('verification_runs')
