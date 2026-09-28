from alembic import op
import sqlalchemy as sa
revision='20260911_198'; down_revision='20260911_197'; branch_labels=None; depends_on=None

def upgrade():
    b=op.get_bind(); insp=sa.inspect(b)
    if 'camera_canvas_sessions' not in insp.get_table_names():
        op.create_table('camera_canvas_sessions',
            sa.Column('id',sa.Integer(),primary_key=True),
            sa.Column('user_id',sa.String(),sa.ForeignKey('users.user_id'),nullable=False),
            sa.Column('title',sa.String(255),nullable=False,server_default='Camera Canvas'),
            sa.Column('source_filename',sa.String(255)),
            sa.Column('scene_json',sa.Text(),nullable=False),
            sa.Column('history_json',sa.Text(),nullable=False,server_default='[]'),
            sa.Column('status',sa.String(30),nullable=False,server_default='ready'),
            sa.Column('confidence',sa.Float(),nullable=False,server_default='0'),
            sa.Column('created_at',sa.String(),nullable=False),
            sa.Column('updated_at',sa.String(),nullable=False),
        )
    existing={i['name'] for i in sa.inspect(b).get_indexes('camera_canvas_sessions')}
    if 'ix_camera_canvas_user_updated' not in existing:
        op.create_index('ix_camera_canvas_user_updated','camera_canvas_sessions',['user_id','updated_at'])

def downgrade():
    b=op.get_bind();
    if 'camera_canvas_sessions' in sa.inspect(b).get_table_names(): op.drop_table('camera_canvas_sessions')
