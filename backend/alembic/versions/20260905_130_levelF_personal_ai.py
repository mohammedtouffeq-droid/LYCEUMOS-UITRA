"""Level F personal AI profile and pedagogy observations."""
from alembic import op
import sqlalchemy as sa
revision='20260905_130_levelF_personal_ai'
down_revision='20260905_120_level5_verification'
branch_labels=None
depends_on=None

def upgrade():
    bind=op.get_bind(); existing=set(sa.inspect(bind).get_table_names())
    if 'learner_personal_profile' not in existing:
        op.create_table('learner_personal_profile',sa.Column('student_id',sa.String(),sa.ForeignKey('users.user_id'),primary_key=True),sa.Column('preferred_name',sa.String()),sa.Column('language',sa.String(),nullable=False,server_default='en'),sa.Column('timezone',sa.String(),nullable=False,server_default='UTC'),sa.Column('metadata_json',sa.Text(),nullable=False,server_default='{}'),sa.Column('privacy_json',sa.Text(),nullable=False,server_default='{}'),sa.Column('updated_at',sa.String(),nullable=False))
    if 'learner_style_observations' not in existing:
        if 'learner_style_observations' not in existing: op.create_table('learner_style_observations',sa.Column('id',sa.Integer(),primary_key=True,autoincrement=True),sa.Column('student_id',sa.String(),sa.ForeignKey('users.user_id'),nullable=False),sa.Column('style',sa.String(),nullable=False),sa.Column('signal',sa.String(),nullable=False),sa.Column('source',sa.String(),nullable=False,server_default='conversation'),sa.Column('created_at',sa.String(),nullable=False))
    if 'learner_style_observations' in existing:
        indexes={i['name'] for i in sa.inspect(bind).get_indexes('learner_style_observations')}
        if 'ix_style_observations_student_created' not in indexes:
            op.create_index('ix_style_observations_student_created','learner_style_observations',['student_id','created_at'])

def downgrade():
    bind=op.get_bind(); existing=set(sa.inspect(bind).get_table_names())
    if 'learner_style_observations' in existing:
        try: op.drop_index('ix_style_observations_student_created',table_name='learner_style_observations')
        except Exception: pass
        op.drop_table('learner_style_observations')
    if 'learner_personal_profile' in existing: op.drop_table('learner_personal_profile')
