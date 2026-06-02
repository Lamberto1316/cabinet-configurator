"""manual_replace_sqlalchemy_enum_with_python_enum

Revision ID: dc0adbe9b7b6
Revises: 878aaacb25c7
Create Date: 2025-12-20 16:11:19.733176

"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = "dc0adbe9b7b6"
down_revision: Union[str, None] = "878aaacb25c7"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    pass


def downgrade() -> None:
    pass
