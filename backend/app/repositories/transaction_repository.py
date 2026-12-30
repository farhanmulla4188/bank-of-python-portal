
from sqlalchemy import func, select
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

def get_total_deposits(db: Session):
    statement = select(
        func.coalesce(func.sum(Transaction.amount), 0)
    ).where(
        Transaction.transaction_type == TransactionType.DEPOSIT
    )

    return db.scalar(statement)


def get_total_withdrawals(db: Session):
    statement = select(
        func.coalesce(func.sum(Transaction.amount), 0)
    ).where(
        Transaction.transaction_type == TransactionType.WITHDRAWAL
    )

    return db.scalar(statement)
def get_all_transactions(
    db: Session,
    search: str | None = None,
    transaction_type: TransactionType | None = None,
    start_date: datetime | None = None,
    end_date: datetime | None = None,
    skip: int = 0,
    limit: int | None = 10,
):
    from app.models.account import Account

    statement = (
        select(Transaction)
        .join(Account, Transaction.account_id == Account.id)
    )

    if search:
        statement = statement.where(
            Account.account_number.ilike(f"%{search}%")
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
def get_all_transactions_count(
    db: Session,
    search: str | None = None,
    transaction_type: TransactionType | None = None,
    start_date: datetime | None = None,
    end_date: datetime | None = None,
):
    from app.models.account import Account

    statement = (
        select(func.count(Transaction.id))
        .join(Account, Transaction.account_id == Account.id)
    )

    if search:
        statement = statement.where(
            Account.account_number.ilike(f"%{search}%")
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

    return db.scalar(statement) or 0
def get_transaction_by_id(
    db: Session,
    transaction_id: int,
):
    statement = (
        select(Transaction)
        .where(Transaction.id == transaction_id)
    )

    return db.scalar(statement)