"""Phase 5 search expansion for transcripts and audio metadata."""
from alembic import op
import sqlalchemy as sa
revision='20260910_182'
down_revision='20260910_181'
branch_labels=None
depends_on=None

def upgrade():
    b=op.get_bind()
    if 'search_media_documents' not in set(sa.inspect(b).get_table_names()):
        op.create_table(
            'search_media_documents',
            sa.Column('id',sa.Integer,primary_key=True),
            sa.Column('entity_type',sa.String(40),nullable=False),
            sa.Column('entity_id',sa.String(255),nullable=False),
            sa.Column('owner_id',sa.String(),nullable=False),
            sa.Column('title',sa.String(500),nullable=False),
            sa.Column('body',sa.Text,nullable=False,server_default=''),
            sa.Column('language',sa.String(20),nullable=False,server_default='en'),
            sa.Column('metadata_json',sa.Text,nullable=False,server_default='{}'),
            sa.Column('updated_at',sa.String(),nullable=False),
            sa.UniqueConstraint('entity_type','entity_id',name='uq_search_media_document'),
        )
        op.create_index('ix_search_media_owner','search_media_documents',['owner_id','updated_at'])

def downgrade():
    b=op.get_bind()
    if 'search_media_documents' in set(sa.inspect(b).get_table_names()):
        op.drop_table('search_media_documents')
