
import pytest
from decimal import Decimal
from uuid import uuid4

from sqlalchemy.exc import IntegrityError

from app.models.user import User, UserRole
from app.models.account import Account, AccountType, AccountStatus
from app.models.transaction import Transaction, TransactionType


# =========================================
# TEST HELPERS
# =========================================

def create_user(db_session):
    unique_id = uuid4().hex

    user = User(
        full_name="Deletion Test User",
        email=f"deletion_{unique_id}@example.com",
        phone="9876543210",
        password_hash="test_password_hash",
        role=UserRole.CUSTOMER,
    )

    db_session.add(user)
    db_session.flush()

    return user


def create_account(db_session, user):
    account = Account(
        user_id=user.id,
        account_number="10" + uuid4().hex[:10].upper(),
        account_type=AccountType.SAVINGS,
        balance=Decimal("5000.00"),
        status=AccountStatus.ACTIVE,
    )

    db_session.add(account)
    db_session.flush()

    return account


# =========================================
# TEST 1: USER DELETION PROTECTION
# =========================================

def test_user_with_accounts_cannot_be_deleted(db_session):
    user = create_user(db_session)
    user_id = user.id

    create_account(db_session, user)

    # User deletion should fail because account exists.
    with pytest.raises(IntegrityError):
        with db_session.begin_nested():
            db_session.delete(user)
            db_session.flush()

    # User must still exist.
    assert db_session.get(User, user_id) is not None


# =========================================
# TEST 2: ACCOUNT DELETION PROTECTION
# =========================================

def test_account_with_transactions_cannot_be_deleted(db_session):
    user = create_user(db_session)
    account = create_account(db_session, user)
    account_id = account.id

    transaction = Transaction(
        account_id=account.id,
        transaction_type=TransactionType.DEPOSIT,
        amount=Decimal("1000.00"),
        description="Deletion protection test",
        balance_after=Decimal("5000.00"),
    )

    db_session.add(transaction)
    db_session.flush()

    # Account deletion should fail because transaction exists.
    with pytest.raises(IntegrityError):
        with db_session.begin_nested():
            db_session.delete(account)
            db_session.flush()

    # Account must still exist.
    assert db_session.get(Account, account_id) is not None
