
from sqlalchemy.orm import Session

from app.models.account import AccountStatus
from app.models.user import User

from app.repositories import account_repository, user_repository,transaction_repository
from datetime import datetime

from app.models.transaction import TransactionType


def deactivate_user(
    db: Session,
    user_id: int,
    current_admin: User,
):
    user = user_repository.get_user_by_id(
        db=db,
        user_id=user_id,
    )

    if user is None:
        return None

    if user.id == current_admin.id:
        raise ValueError("Admin cannot deactivate their own account")

    if not user.is_active:
        raise ValueError("User is already inactive")

    user.is_active = False

    db.flush()

    return user


def activate_user(
    db: Session,
    user_id: int,
):
    user = user_repository.get_user_by_id(
        db=db,
        user_id=user_id,
    )

    if user is None:
        return None

    if user.is_active:
        raise ValueError("User is already active")

    user.is_active = True

    db.flush()

    return user



def get_all_accounts(
    db: Session,
    search: str | None = None,
    status: AccountStatus | None = None,
    page: int = 1,
    page_size: int = 10,
):
    return account_repository.get_all_accounts(
        db=db,
        search=search,
        status=status,
        page=page,
        page_size=page_size,
    )


def export_all_accounts(
    db: Session,
    search: str | None = None,
    status: AccountStatus | None = None,
):
    return account_repository.get_all_accounts(
        db=db,
        search=search,
        status=status,
        page=None,
        page_size=None,
    )


def block_account(
    db: Session,
    account_id: int,
):
    account = account_repository.get_account_by_id(
        db=db,
        account_id=account_id,
    )

    if account is None:
        return None

    if account.status == AccountStatus.CLOSED:
        raise ValueError("Closed account cannot be blocked")

    if account.status == AccountStatus.BLOCKED:
        raise ValueError("Account is already blocked")

    account.status = AccountStatus.BLOCKED

    db.flush()

    return account


def unblock_account(
    db: Session,
    account_id: int,
):
    account = account_repository.get_account_by_id(
        db=db,
        account_id=account_id,
    )

    if account is None:
        return None

    if account.status == AccountStatus.CLOSED:
        raise ValueError("Closed account cannot be unblocked")

    if account.status == AccountStatus.ACTIVE:
        raise ValueError("Account is already active")

    account.status = AccountStatus.ACTIVE

    db.flush()

    return account
def get_all_transactions(
    db: Session,
    search: str | None = None,
    transaction_type: TransactionType | None = None,
    start_date: datetime | None = None,
    end_date: datetime | None = None,
    page: int = 1,
    page_size: int = 10,
):
    skip = (page - 1) * page_size

    transactions = transaction_repository.get_all_transactions(
        db=db,
        search=search,
        transaction_type=transaction_type,
        start_date=start_date,
        end_date=end_date,
        skip=skip,
        limit=page_size,
    )

    total = transaction_repository.get_all_transactions_count(
        db=db,
        search=search,
        transaction_type=transaction_type,
        start_date=start_date,
        end_date=end_date,
    )

    return {
        "items": transactions,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size,
    }
def get_transaction_details(
    db: Session,
    transaction_id: int,
):
    transaction = transaction_repository.get_transaction_by_id(
        db=db,
        transaction_id=transaction_id,
    )

    return transaction

def export_all_transactions(
    db: Session,
    search: str | None = None,
    transaction_type: TransactionType | None = None,
    start_date: datetime | None = None,
    end_date: datetime | None = None,
):
    return transaction_repository.get_all_transactions(
        db=db,
        search=search,
        transaction_type=transaction_type,
        start_date=start_date,
        end_date=end_date,
        skip=0,
        limit=None,
    )
def get_account_details(
    db: Session,
    account_id: int,
):
    account = account_repository.get_account_details_by_id(
        db=db,
        account_id=account_id,
    )

    return account
# =========================================
# ADMIN USER DETAILS
# =========================================

def get_user_details(
    db: Session,
    user_id: int,
):
    user = user_repository.get_user_by_id(
        db=db,
        user_id=user_id,
    )

    return user