
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.account import Account


def create_account(db: Session, account: Account):
    db.add(account)
    db.flush()
    return account


def get_account_by_number(db: Session, account_number: str):
    statement = select(Account).where(
        Account.account_number == account_number
    )
    return db.scalar(statement)


def get_account_by_id(db: Session, account_id: int):
    statement = select(Account).where(
        Account.id == account_id
    )
    return db.scalar(statement)


def get_accounts_by_user_id(db: Session, user_id: int):
    statement = (
        select(Account)
        .where(Account.user_id == user_id)
        .order_by(Account.id.desc())
    )
    return list(db.scalars(statement).all())


def get_account_by_id_and_user_id(
    db: Session,
    account_id: int,
    user_id: int,
):
    statement = select(Account).where(
        Account.id == account_id,
        Account.user_id == user_id,
    )
    return db.scalar(statement)


def get_account_for_update(
    db: Session,
    account_id: int,
    user_id: int,
):
    statement = (
        select(Account)
        .where(
            Account.id == account_id,
            Account.user_id == user_id,
        )
        .with_for_update()
    )
    return db.scalar(statement)
