
import secrets
from decimal import Decimal

from sqlalchemy.orm import Session

from app.core.security import (
    create_access_token,
    hash_password,
    verify_password,
)
from app.models.user import User, UserRole
from app.models.account import Account, AccountType, AccountStatus
from app.repositories import user_repository, account_repository
from app.schemas.auth import RegisterRequest


def generate_account_number(db: Session) -> str:
    """Generate a unique 12-digit account number."""
    for _ in range(10):
        account_number = "10" + "".join(
            secrets.choice("0123456789") for _ in range(10)
        )

        existing_account = account_repository.get_account_by_number(
            db, account_number
        )

        if not existing_account:
            return account_number

    raise RuntimeError("Unable to generate a unique account number")


def register_user(db: Session, data: RegisterRequest):
    email = str(data.email).lower()

    existing_user = user_repository.get_user_by_email(db, email)
    if existing_user:
        return None

    user = User(
        full_name=data.full_name,
        email=email,
        phone=data.phone,
        password_hash=hash_password(data.password),
        role=UserRole.CUSTOMER,
    )

    user_repository.create_user(db, user)

    account = Account(
        owner=user,
        account_number=generate_account_number(db),
        account_type=AccountType.SAVINGS,
        balance=Decimal("0.00"),
        status=AccountStatus.ACTIVE,
    )

    account_repository.create_account(db, account)

    return user


def authenticate_user(db: Session, email: str, password: str):
    user = user_repository.get_user_by_email(db, email.lower())

    if not user or not user.is_active:
        return None

    if not verify_password(password, user.password_hash):
        return None

    token = create_access_token(user.id)
    return token, user
