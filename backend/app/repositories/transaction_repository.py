
from sqlalchemy import select
from sqlalchemy.orm import Session
from app.models.transaction import Transaction, TransactionType
from datetime import datetime



def create_transaction(db: Session, transaction: Transaction):
    db.add(transaction)
    db.flush()
    return transaction






def get_transactions_by_account_id(
    db: Session,
    account_id: int,
    skip: int = 0,
    limit: int = 10,
    transaction_type: TransactionType | None = None,
    start_date: datetime | None = None,
    end_date: datetime | None = None,
):
    statement = select(Transaction).where(
        Transaction.account_id == account_id
    )

    if transaction_type is not None:
        statement = statement.where(
            Transaction.transaction_type == transaction_type
        )

    if start_date is not None:
        statement = statement.where(
            Transaction.created_at >= start_date
        )

    if end_date is not None:
        statement = statement.where(
            Transaction.created_at < end_date
        )

    statement = (
        statement
        .order_by(
            Transaction.created_at.desc(),
            Transaction.id.desc(),
        )
        .offset(skip)
        .limit(limit)
    )

    return list(db.scalars(statement).all())
