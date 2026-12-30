
from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from app.models.user import User, UserRole


def get_all_users(
    db: Session,
    page: int = 1,
    page_size: int = 10,
    search: str | None = None,
    role: UserRole | None = None,
    is_active: bool | None = None,
):
    statement = select(User)

    if search:
        search_term = f"%{search.strip()}%"

        statement = statement.where(
            or_(
                User.full_name.ilike(search_term),
                User.email.ilike(search_term),
            )
        )

    if role is not None:
        statement = statement.where(User.role == role)

    if is_active is not None:
        statement = statement.where(User.is_active == is_active)

    offset = (page - 1) * page_size

    statement = (
        statement
        .order_by(User.id.desc())
        .offset(offset)
        .limit(page_size)
    )

    return list(db.scalars(statement).all())


def get_user_by_email(db: Session, email: str):
    statement = select(User).where(User.email == email)
    return db.scalar(statement)


def get_user_by_id(db: Session, user_id: int):
    statement = select(User).where(User.id == user_id)
    return db.scalar(statement)


def create_user(db: Session, user: User):
    db.add(user)
    db.flush()
    return user

def get_total_users(db: Session) -> int:
    from sqlalchemy import func

    statement = select(func.count(User.id))
    return db.scalar(statement) or 0


def get_total_users_by_role(
    db: Session,
    role: UserRole,
) -> int:
    from sqlalchemy import func

    statement = select(func.count(User.id)).where(
        User.role == role
    )
    return db.scalar(statement) or 0


def get_total_users_by_status(
    db: Session,
    is_active: bool,
) -> int:
    from sqlalchemy import func

    statement = select(func.count(User.id)).where(
        User.is_active == is_active
    )
    return db.scalar(statement) or 0
