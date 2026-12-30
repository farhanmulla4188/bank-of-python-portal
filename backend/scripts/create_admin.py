
import getpass

from sqlalchemy.orm import Session

from app.core.security import hash_password
from app.db.database import SessionLocal
from app.models.user import User, UserRole
from app.repositories import user_repository


def create_admin():
    print("=== Bank of Python Portal: Create Admin ===")

    full_name = input("Full name: ").strip()
    email = input("Email: ").strip().lower()
    phone = input("Phone: ").strip()

    password = getpass.getpass("Password: ")
    confirm_password = getpass.getpass("Confirm password: ")

    if not full_name or not email or not phone:
        print("Error: All fields are required.")
        return

    if password != confirm_password:
        print("Error: Passwords do not match.")
        return

    if len(password) < 8:
        print("Error: Password must be at least 8 characters.")
        return
    if len(password) > 128:
        print("Error: Password must not exceed 128 characters.")
        return
    db: Session = SessionLocal()

    try:
        existing_user = user_repository.get_user_by_email(db, email)

        if existing_user:
            print("Error: This email is already registered.")
            return

        admin = User(
            full_name=full_name,
            email=email,
            phone=phone,
            password_hash=hash_password(password),
            role=UserRole.ADMIN,
            is_active=True,
        )

        user_repository.create_user(db, admin)
        db.commit()

        print(f"Admin created successfully. User ID: {admin.id}")

    except Exception:
        db.rollback()
        raise

    finally:
        db.close()


if __name__ == "__main__":
    create_admin()
