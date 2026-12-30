
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.account import Account, AccountStatus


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

def get_total_accounts(db: Session) -> int:
    statement = select(func.count(Account.id))
    return db.scalar(statement) or 0




def get_all_accounts(
    db: Session,
    search: str | None = None,
    status: AccountStatus | None = None,
    page: int | None = 1,
    page_size: int | None = 10,
):
    statement = select(Account)

    if search:
        search_term = f"%{search.strip()}%"
        statement = statement.where(
            Account.account_number.ilike(search_term)
        )

    if status is not None:
        statement = statement.where(
            Account.status == status
        )

    statement = statement.order_by(Account.id.desc())

    if page is not None and page_size is not None:
        statement = (
            statement
            .offset((page - 1) * page_size)
            .limit(page_size)
        )

    return list(db.scalars(statement).all())


def get_account_details_by_id(
    db: Session,
    account_id: int,
):
    statement = (
        select(Account)
        .where(Account.id == account_id)
    )

    return db.scalar(statement)
def get_accounts_for_transfer(
    db: Session,
    account_ids: list[int],
):
    statement = (
        select(Account)
        .where(Account.id.in_(account_ids))
        .order_by(Account.id.asc())
        .with_for_update()
    )

    return list(db.scalars(statement).all())