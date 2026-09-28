"""Lyceum Video Lecture Library Migration: 20260911_203.

Introduces video_channels, video_playlists, video_lectures,
video_lecture_mappings, video_ingestion_jobs, and video_verification_audit.
"""
from alembic import op
import sqlalchemy as sa

revision = '20260911_203'
down_revision = '20260911_202'
branch_labels = None
depends_on = None


def upgrade():
    b = op.get_bind()
    insp = sa.inspect(b)
    tables = set(insp.get_table_names())

    if 'video_channels' not in tables:
        op.create_table(
            'video_channels',
            sa.Column('id', sa.String(100), primary_key=True),
            sa.Column('channel_name', sa.String(200), nullable=False),
            sa.Column('youtube_channel_id', sa.String(100)),
            sa.Column('youtube_channel_url', sa.String(500), nullable=False),
            sa.Column('primary_language', sa.String(50), nullable=False),
            sa.Column('secondary_languages_json', sa.Text(), nullable=False, server_default='[]'),
            sa.Column('subjects_json', sa.Text(), nullable=False, server_default='[]'),
            sa.Column('description', sa.Text()),
            sa.Column('quality_tier', sa.String(30), nullable=False, server_default='PRIMARY'),
            sa.Column('verification_status', sa.String(30), nullable=False, server_default='VERIFIED'),
            sa.Column('source', sa.String(100), nullable=False, server_default='curated_registry'),
            sa.Column('created_at', sa.String(50), nullable=False),
            sa.Column('updated_at', sa.String(50), nullable=False),
        )

    if 'video_playlists' not in tables:
        op.create_table(
            'video_playlists',
            sa.Column('id', sa.String(100), primary_key=True),
            sa.Column('channel_id', sa.String(100), sa.ForeignKey('video_channels.id'), nullable=False),
            sa.Column('playlist_name', sa.String(300), nullable=False),
            sa.Column('youtube_playlist_id', sa.String(100)),
            sa.Column('youtube_playlist_url', sa.String(500)),
            sa.Column('language', sa.String(50), nullable=False),
            sa.Column('subject', sa.String(100), nullable=False),
            sa.Column('grade_level', sa.String(50)),
            sa.Column('chapter', sa.String(150)),
            sa.Column('course_type', sa.String(50), nullable=False, server_default='full_course'),
            sa.Column('video_count', sa.Integer(), nullable=False, server_default='0'),
            sa.Column('verification_status', sa.String(30), nullable=False, server_default='VERIFIED'),
            sa.Column('created_at', sa.String(50), nullable=False),
            sa.Column('updated_at', sa.String(50), nullable=False),
        )

    if 'video_lectures' not in tables:
        op.create_table(
            'video_lectures',
            sa.Column('id', sa.String(100), primary_key=True),
            sa.Column('youtube_video_id', sa.String(30), nullable=False, unique=True),
            sa.Column('youtube_url', sa.String(500), nullable=False),
            sa.Column('original_title', sa.String(500), nullable=False),
            sa.Column('channel_id', sa.String(100), sa.ForeignKey('video_channels.id'), nullable=False),
            sa.Column('playlist_id', sa.String(100), sa.ForeignKey('video_playlists.id'), nullable=True),
            sa.Column('thumbnail_url', sa.String(500)),
            sa.Column('duration_seconds', sa.Integer(), nullable=True),
            sa.Column('duration_formatted', sa.String(30), nullable=True),
            sa.Column('published_at', sa.String(50), nullable=True),
            sa.Column('language', sa.String(50), nullable=False),
            sa.Column('subject', sa.String(100), nullable=False),
            sa.Column('board', sa.String(100), nullable=True),
            sa.Column('grade', sa.String(50), nullable=True),
            sa.Column('chapter', sa.String(150), nullable=False),
            sa.Column('topic', sa.String(150), nullable=True),
            sa.Column('subtopic', sa.String(150), nullable=True),
            sa.Column('academic_tags_json', sa.Text(), nullable=False, server_default='[]'),
            sa.Column('description', sa.Text(), nullable=True),
            sa.Column('verification_status', sa.String(30), nullable=False, server_default='VERIFIED'),
            sa.Column('quality_rating', sa.String(30), nullable=False, server_default='PRIMARY'),
            sa.Column('views_count_approx', sa.String(50), nullable=True),
            sa.Column('created_at', sa.String(50), nullable=False),
            sa.Column('updated_at', sa.String(50), nullable=False),
            sa.Column('last_verified_at', sa.String(50), nullable=False),
        )

    if 'video_lecture_mappings' not in tables:
        op.create_table(
            'video_lecture_mappings',
            sa.Column('id', sa.Integer(), primary_key=True, autoincrement=True),
            sa.Column('lecture_id', sa.String(100), sa.ForeignKey('video_lectures.id'), nullable=False),
            sa.Column('subject', sa.String(100), nullable=False),
            sa.Column('chapter', sa.String(150), nullable=False),
            sa.Column('topic', sa.String(150)),
            sa.Column('curriculum_pack_id', sa.String(100)),
            sa.Column('created_at', sa.String(50), nullable=False),
            sa.UniqueConstraint('lecture_id', 'subject', 'chapter', name='uq_lecture_subject_chapter'),
        )

    if 'video_ingestion_jobs' not in tables:
        op.create_table(
            'video_ingestion_jobs',
            sa.Column('id', sa.String(100), primary_key=True),
            sa.Column('channel_id', sa.String(100), nullable=True),
            sa.Column('job_type', sa.String(50), nullable=False),
            sa.Column('status', sa.String(30), nullable=False, server_default='queued'),
            sa.Column('total_items', sa.Integer(), nullable=False, server_default='0'),
            sa.Column('processed_items', sa.Integer(), nullable=False, server_default='0'),
            sa.Column('verified_items', sa.Integer(), nullable=False, server_default='0'),
            sa.Column('error_count', sa.Integer(), nullable=False, server_default='0'),
            sa.Column('error_log_json', sa.Text(), nullable=False, server_default='[]'),
            sa.Column('started_at', sa.String(50), nullable=True),
            sa.Column('finished_at', sa.String(50), nullable=True),
        )

    if 'video_verification_audit' not in tables:
        op.create_table(
            'video_verification_audit',
            sa.Column('id', sa.Integer(), primary_key=True, autoincrement=True),
            sa.Column('video_id', sa.String(100), sa.ForeignKey('video_lectures.id'), nullable=False),
            sa.Column('field_name', sa.String(100), nullable=False),
            sa.Column('old_value', sa.Text()),
            sa.Column('new_value', sa.Text()),
            sa.Column('source', sa.String(100), nullable=False),
            sa.Column('verified_at', sa.String(50), nullable=False),
        )

    # Safe index creation
    existing_tables = set(sa.inspect(b).get_table_names())
    for name, tbl, cols, u in [
        ('ix_video_channels_lang', 'video_channels', ['primary_language', 'verification_status'], False),
        ('ix_video_playlists_channel', 'video_playlists', ['channel_id'], False),
        ('ix_video_playlists_subject', 'video_playlists', ['language', 'subject'], False),
        ('ix_video_lectures_lang_subj', 'video_lectures', ['language', 'subject', 'verification_status'], False),
        ('ix_video_lectures_chapter', 'video_lectures', ['chapter'], False),
        ('ix_video_lectures_channel', 'video_lectures', ['channel_id'], False),
        ('ix_lecture_mappings_lookup', 'video_lecture_mappings', ['subject', 'chapter'], False),
        ('ix_video_audit_video', 'video_verification_audit', ['video_id'], False),
    ]:
        if tbl in existing_tables:
            current_indexes = {i['name'] for i in sa.inspect(b).get_indexes(tbl)}
            if name not in current_indexes:
                op.create_index(name, tbl, cols, unique=u)


def downgrade():
    b = op.get_bind()
    insp = sa.inspect(b)
    current_tables = set(insp.get_table_names())
    for table in [
        'video_verification_audit',
        'video_ingestion_jobs',
        'video_lecture_mappings',
        'video_lectures',
        'video_playlists',
        'video_channels',
    ]:
        if table in current_tables:
            op.drop_table(table)
