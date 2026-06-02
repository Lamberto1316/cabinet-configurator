"""add svg_url column properly

Revision ID: 6e361e903ce5
Revises: a1b2c3d4e5f6
Create Date: 2026-01-26 18:51:50.756036

"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = '6e361e903ce5'
down_revision = 'a1b2c3d4e5f6'
branch_labels = None
depends_on = None


def upgrade():
    # ТОЛЬКО добавляем столбец svg_url
    op.add_column('components', 
        sa.Column('svg_url', sa.String(length=500), nullable=True)
    )


def downgrade():
    # Удаляем столбец при откате
    op.drop_column('components', 'svg_url')