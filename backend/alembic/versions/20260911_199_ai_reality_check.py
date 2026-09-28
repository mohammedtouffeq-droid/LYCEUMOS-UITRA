from alembic import op
import sqlalchemy as sa
revision='20260911_199'; down_revision='20260911_198'; branch_labels=None; depends_on=None

def upgrade():
    b=op.get_bind(); insp=sa.inspect(b)
    if 'tier4_reality_checks' not in insp.get_table_names():
        op.create_table('tier4_reality_checks',
            sa.Column('id',sa.Integer(),primary_key=True),
            sa.Column('user_id',sa.String(),sa.ForeignKey('users.user_id'),nullable=False),
            sa.Column('topic',sa.String(255),nullable=False),
            sa.Column('context_json',sa.Text(),nullable=False),
            sa.Column('question',sa.Text(),nullable=False),
            sa.Column('expected_evidence_json',sa.Text(),nullable=False),
            sa.Column('status',sa.String(30),nullable=False,server_default='active'),
            sa.Column('answer_text',sa.Text()),
            sa.Column('confidence',sa.Float()),
            sa.Column('score',sa.Float()),
            sa.Column('feedback',sa.Text()),
            sa.Column('mastery_signal',sa.Float()),
            sa.Column('created_at',sa.String(),nullable=False),
            sa.Column('completed_at',sa.String()),
        )
    existing={i['name'] for i in sa.inspect(b).get_indexes('tier4_reality_checks')}
    if 'ix_tier4_reality_user_status' not in existing:
        op.create_index('ix_tier4_reality_user_status','tier4_reality_checks',['user_id','status'])

def downgrade():
    b=op.get_bind(); insp=sa.inspect(b)
    if 'tier4_reality_checks' in insp.get_table_names(): op.drop_table('tier4_reality_checks')
