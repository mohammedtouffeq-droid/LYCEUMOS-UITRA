"""Level 4 learner journey memory and mastery analytics."""
from alembic import op
import sqlalchemy as sa
revision='20260905_110'; down_revision='20260904_100'; branch_labels=None; depends_on=None

def upgrade():
    bind=op.get_bind(); existing=set(sa.inspect(bind).get_table_names())
    if 'learner_skill_mastery' not in existing:
        op.create_table('learner_skill_mastery',sa.Column('student_id',sa.String,sa.ForeignKey('users.user_id'),primary_key=True),sa.Column('skill_key',sa.String,primary_key=True),sa.Column('label',sa.String,nullable=False),sa.Column('syllabus_path',sa.String,nullable=False,server_default=''),sa.Column('p_known',sa.String,nullable=False,server_default='0.30'),sa.Column('mastery',sa.String,nullable=False,server_default='0.30'),sa.Column('attempts',sa.Integer,nullable=False,server_default='0'),sa.Column('correct_count',sa.Integer,nullable=False,server_default='0'),sa.Column('avg_response_seconds',sa.String,nullable=False,server_default='0'),sa.Column('last_seen',sa.String),sa.Column('next_review_at',sa.String),sa.Column('half_life_days',sa.String,nullable=False,server_default='2'),sa.Column('updated_at',sa.String,nullable=False))
    if 'learner_error_patterns' not in existing:
        op.create_table('learner_error_patterns',sa.Column('student_id',sa.String,sa.ForeignKey('users.user_id'),primary_key=True),sa.Column('archetype',sa.String,primary_key=True),sa.Column('count',sa.Integer,nullable=False,server_default='0'),sa.Column('last_seen',sa.String,nullable=False),sa.Column('examples_json',sa.Text,nullable=False,server_default='[]'))
    if 'learner_misconceptions' not in existing:
        op.create_table('learner_misconceptions',sa.Column('id',sa.Integer,primary_key=True),sa.Column('student_id',sa.String,sa.ForeignKey('users.user_id'),nullable=False),sa.Column('skill_key',sa.String,nullable=False),sa.Column('statement',sa.Text,nullable=False),sa.Column('severity',sa.String,nullable=False,server_default='0.5'),sa.Column('occurrences',sa.Integer,nullable=False,server_default='1'),sa.Column('first_seen',sa.String,nullable=False),sa.Column('last_seen',sa.String,nullable=False),sa.Column('status',sa.String,nullable=False,server_default='active'))
    if 'learner_memory_episodes' not in existing:
        op.create_table('learner_memory_episodes',sa.Column('id',sa.Integer,primary_key=True),sa.Column('student_id',sa.String,sa.ForeignKey('users.user_id'),nullable=False),sa.Column('topic',sa.String,nullable=False),sa.Column('summary',sa.Text,nullable=False),sa.Column('content',sa.Text,nullable=False),sa.Column('importance',sa.String,nullable=False,server_default='0.5'),sa.Column('created_at',sa.String,nullable=False),sa.Column('last_accessed',sa.String,nullable=False),sa.Column('decay_half_life_days',sa.String,nullable=False,server_default='30'))
    if 'learner_profile_memory' not in existing:
        op.create_table('learner_profile_memory',sa.Column('student_id',sa.String,sa.ForeignKey('users.user_id'),primary_key=True),sa.Column('cognitive_minutes_threshold',sa.Integer,nullable=False,server_default='30'),sa.Column('optimal_time_json',sa.Text,nullable=False,server_default='{}'),sa.Column('explanation_preferences_json',sa.Text,nullable=False,server_default='{}'),sa.Column('goal_json',sa.Text,nullable=False,server_default='{}'),sa.Column('frustration_index',sa.String,nullable=False,server_default='0.5'),sa.Column('patience_index',sa.String,nullable=False,server_default='0.5'),sa.Column('updated_at',sa.String,nullable=False))

def downgrade():
    for t in ['learner_profile_memory','learner_memory_episodes','learner_misconceptions','learner_error_patterns','learner_skill_mastery']:
        op.drop_table(t)
