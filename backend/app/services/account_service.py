
from sqlalchemy.orm import Session

from app.models.user import User
from app.repositories import account_repository


def get_my_accounts(db: Session, current_user: User):
    return account_repository.get_accounts_by_user_id(
        db=db,
        user_id=current_user.id,
    )


def get_my_account_by_id(
    db: Session,
    account_id: int,
    current_user: User,
):
    return account_repository.get_account_by_id_and_user_id(
        db=db,
        account_id=account_id,
        user_id=current_user.id,
    )
