
from decimal import Decimal

from sqlalchemy.orm import Session

from app.models.account import AccountStatus
from app.models.transaction import Transaction, TransactionType
from app.models.user import User
from app.repositories import account_repository, transaction_repository
from datetime import datetime

def deposit_money(
    db: Session,
    account_id: int,
    current_user: User,
    amount: Decimal,
    description: str | None = None,
):
    if amount <= 0:
        raise ValueError("Amount must be greater than zero")

    if amount.as_tuple().exponent < -2:
        raise ValueError("Amount cannot have more than 2 decimal places")
    account = account_repository.get_account_for_update(
        db=db,
        account_id=account_id,
        user_id=current_user.id,
    )

    if account is None:
        return None

    if account.status != AccountStatus.ACTIVE:
        raise ValueError("Account is not active")

    account.balance += amount

    transaction = Transaction(
        account_id=account.id,
        transaction_type=TransactionType.DEPOSIT,
        amount=amount,
        description=description or "Cash deposit",
        balance_after=account.balance,
    )

    transaction_repository.create_transaction(db, transaction)

    db.flush()
    return transaction


def withdraw_money(
    db: Session,
    account_id: int,
    current_user: User,
    amount: Decimal,
    description: str | None = None,
):
    if amount <= 0:
        raise ValueError("Amount must be greater than zero")

    if amount.as_tuple().exponent < -2:
        raise ValueError("Amount cannot have more than 2 decimal places")
    account = account_repository.get_account_for_update(
        db=db,
        account_id=account_id,
        user_id=current_user.id,
    )

    if account is None:
        return None

    if account.status != AccountStatus.ACTIVE:
        raise ValueError("Account is not active")

    if account.balance < amount:
        raise ValueError("Insufficient account balance")

    account.balance -= amount

    transaction = Transaction(
        account_id=account.id,
        transaction_type=TransactionType.WITHDRAWAL,
        amount=amount,
        description=description or "Cash withdrawal",
        balance_after=account.balance,
    )

    transaction_repository.create_transaction(db, transaction)

    db.flush()
    return transaction




def get_my_transactions(
    db: Session,
    account_id: int,
    current_user: User,
    skip: int = 0,
    limit: int = 10,
    transaction_type: TransactionType | None = None,
    start_date: datetime | None = None,
    end_date: datetime | None = None,
):
    account = account_repository.get_account_by_id_and_user_id(
        db=db,
        account_id=account_id,
        user_id=current_user.id,
    )

    if account is None:
        return None

    return transaction_repository.get_transactions_by_account_id(
        db=db,
        account_id=account.id,
        skip=skip,
        limit=limit,
        transaction_type=transaction_type,
        start_date=start_date,
        end_date=end_date,
    )
