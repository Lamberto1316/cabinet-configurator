"""create_components_table

Revision ID: 5ad79df0a1ae
Revises: b58551f59678
Create Date: 2026-03-20 14:02:47.467008

"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects.postgresql import UUID


# revision identifiers, used by Alembic.
revision: str = "5ad79df0a1ae"
down_revision: Union[str, None] = "b58551f59678"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade():
    op.create_table('components',
        sa.Column('id', UUID(), nullable=False),
        sa.Column('article', sa.String(50), nullable=False),
        sa.Column('name', sa.String(200), nullable=False),
        sa.Column('category', sa.String(50), nullable=True),
        sa.Column('component_type', sa.String(20), nullable=True),
        sa.Column('poles', sa.Integer(), nullable=True),
        sa.Column('width_mm', sa.Integer(), nullable=True),
        sa.Column('height_mm', sa.Integer(), nullable=True),
        sa.Column('rated_current', sa.String(20), nullable=True),
        sa.Column('breaking_capacity', sa.String(20), nullable=True),
        sa.Column('characteristic', sa.String(10), nullable=True),
        sa.Column('manufacturer', sa.String(100), nullable=True),
        sa.Column('price', sa.Numeric(10, 2), nullable=True),
        sa.Column('svg_file', sa.String(500), nullable=True),
        sa.Column('created_at', sa.DateTime(), nullable=True),
        sa.Column('updated_at', sa.DateTime(), nullable=True),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_components_article', 'components', ['article'], unique=True)
    
    # Добавляем данные
    op.execute("""
        INSERT INTO components (id, article, name, category, component_type, width_mm, height_mm, price, manufacturer, svg_file) VALUES 
        (gen_random_uuid(), 'SHCH70-600x2000', 'ЩО-70 20-60-60', 'enclosure', 'enclosure', 600, 2000, 9800.00, 'ЭЛСИТИ', 'enclosures/ЩО-70 20-60-60.svg'),
        (gen_random_uuid(), 'SHCH70-800x2000', 'ЩО-70 20-60-80', 'enclosure', 'enclosure', 800, 2000, 11200.00, 'ЭЛСИТИ', 'enclosures/ЩО-70 20-60-80.svg'),
        (gen_random_uuid(), 'SHCH70-1000x2000', 'ЩО-70 20-60-10', 'enclosure', 'enclosure', 1000, 2000, 12500.00, 'ЭЛСИТИ', 'enclosures/ЩО-70 20-60-10.svg')
    """)

def downgrade():
    op.drop_table('components')
