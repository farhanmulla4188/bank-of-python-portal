
"""protect financial records from cascade deletion

Revision ID: 5dde0ff35b89
Revises: d409464be89c
"""

from typing import Sequence, Union

from alembic import op


revision: str = "5dde0ff35b89"
down_revision: Union[str, Sequence[str], None] = "d409464be89c"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Prevent deleting users who have associated accounts.
    op.drop_constraint(
        "accounts_user_id_fkey",
        "accounts",
        type_="foreignkey",
    )

    op.create_foreign_key(
        "accounts_user_id_fkey",
        "accounts",
        "users",
        ["user_id"],
        ["id"],
        ondelete="RESTRICT",
    )

    # Prevent deleting accounts that have transaction history.
    op.drop_constraint(
        "transactions_account_id_fkey",
        "transactions",
        type_="foreignkey",
    )

    op.create_foreign_key(
        "transactions_account_id_fkey",
        "transactions",
        "accounts",
        ["account_id"],
        ["id"],
        ondelete="RESTRICT",
    )


def downgrade() -> None:
    op.drop_constraint(
        "transactions_account_id_fkey",
        "transactions",
        type_="foreignkey",
    )

    op.create_foreign_key(
        "transactions_account_id_fkey",
        "transactions",
        "accounts",
        ["account_id"],
        ["id"],
        ondelete="CASCADE",
    )

    op.drop_constraint(
        "accounts_user_id_fkey",
        "accounts",
        type_="foreignkey",
    )

    op.create_foreign_key(
        "accounts_user_id_fkey",
        "accounts",
        "users",
        ["user_id"],
        ["id"],
        ondelete="CASCADE",
    )
