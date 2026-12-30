
import csv
from datetime import datetime, timezone
from io import StringIO
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.dependencies.auth import get_current_admin
from app.models.account import AccountStatus
from app.models.transaction import TransactionType
from app.models.user import User, UserRole
from app.repositories import (
    account_repository,
    transaction_repository,
    user_repository,
)
from app.schemas.account import AccountResponse
from app.schemas.admin import (
    AdminDashboardStatsResponse,
    AdminTransactionDetailResponse,
    AdminTransactionListResponse,
)
from app.schemas.user import UserResponse
from app.services import admin_service


router = APIRouter(prefix="/admin", tags=["Admin"])


# ==========================================
# CSV SECURITY HELPER
# ==========================================

def safe_csv_text(value: str | None) -> str:
    if value is None:
        return ""

    if value.lstrip(" \t\r\n").startswith(("=", "+", "-", "@")):
        return "'" + value

    return value


# ==========================================
# ADMIN USER MANAGEMENT
# ==========================================

@router.get("/users", response_model=list[UserResponse])
def get_all_users(
    db: Annotated[Session, Depends(get_db)],
    current_admin: Annotated[User, Depends(get_current_admin)],
    page: Annotated[int, Query(ge=1)] = 1,
    page_size: Annotated[int, Query(ge=1, le=100)] = 10,
    search: Annotated[str | None, Query(min_length=1, max_length=100)] = None,
    role: UserRole | None = None,
    is_active: bool | None = None,
):
    return user_repository.get_all_users(
        db=db,
        page=page,
        page_size=page_size,
        search=search,
        role=role,
        is_active=is_active,
    )


@router.patch("/users/{user_id}/deactivate", response_model=UserResponse)
def deactivate_user(
    user_id: int,
    db: Annotated[Session, Depends(get_db)],
    current_admin: Annotated[User, Depends(get_current_admin)],
):
    try:
        user = admin_service.deactivate_user(
            db=db,
            user_id=user_id,
            current_admin=current_admin,
        )
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error))

    if user is None:
        raise HTTPException(status_code=404, detail="User not found")

    db.commit()
    db.refresh(user)

    return user


@router.patch("/users/{user_id}/activate", response_model=UserResponse)
def activate_user(
    user_id: int,
    db: Annotated[Session, Depends(get_db)],
    current_admin: Annotated[User, Depends(get_current_admin)],
):
    try:
        user = admin_service.activate_user(
            db=db,
            user_id=user_id,
        )
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error))

    if user is None:
        raise HTTPException(status_code=404, detail="User not found")

    db.commit()
    db.refresh(user)

    return user


# ==========================================
# ADMIN USER DETAILS
# ==========================================

@router.get("/users/{user_id}")
def get_admin_user_details(
    user_id: int,
    db: Annotated[Session, Depends(get_db)],
    current_admin: Annotated[User, Depends(get_current_admin)],
):
    user = admin_service.get_user_details(
        db=db,
        user_id=user_id,
    )

    if user is None:
        raise HTTPException(
            status_code=404,
            detail="User not found",
        )

    return {
        "user_id": user.id,
        "full_name": user.full_name,
        "email": user.email,
        "phone": user.phone,
        "role": user.role.value,
        "is_active": user.is_active,
        "created_at": user.created_at,
        "accounts": [
            {
                "account_id": account.id,
                "account_number": account.account_number,
                "account_type": account.account_type.value,
                "balance": account.balance,
                "status": account.status.value,
                "created_at": account.created_at,
            }
            for account in user.accounts
        ],
    }


# ==========================================
# ADMIN DASHBOARD
# ==========================================

@router.get(
    "/dashboard/stats",
    response_model=AdminDashboardStatsResponse,
)
def get_admin_dashboard_stats(
    db: Annotated[Session, Depends(get_db)],
    current_admin: Annotated[User, Depends(get_current_admin)],
):
    return {
        "total_users": user_repository.get_total_users(db),
        "total_customers": user_repository.get_total_users_by_role(
            db, UserRole.CUSTOMER
        ),
        "total_admins": user_repository.get_total_users_by_role(
            db, UserRole.ADMIN
        ),
        "active_users": user_repository.get_total_users_by_status(db, True),
        "inactive_users": user_repository.get_total_users_by_status(db, False),
        "total_accounts": account_repository.get_total_accounts(db),
        "total_deposits": transaction_repository.get_total_deposits(db),
        "total_withdrawals": transaction_repository.get_total_withdrawals(db),
    }


# ==========================================
# ADMIN ACCOUNT MANAGEMENT
# ==========================================

@router.get("/accounts", response_model=list[AccountResponse])
def get_admin_accounts(
    db: Annotated[Session, Depends(get_db)],
    current_admin: Annotated[User, Depends(get_current_admin)],
    page: Annotated[int, Query(ge=1)] = 1,
    page_size: Annotated[int, Query(ge=1, le=100)] = 10,
    search: Annotated[str | None, Query(min_length=1, max_length=20)] = None,
    status: AccountStatus | None = None,
):
    return admin_service.get_all_accounts(
        db=db,
        search=search,
        status=status,
        page=page,
        page_size=page_size,
    )

@router.patch("/accounts/{account_id}/block", response_model=AccountResponse)
def block_admin_account(
    account_id: int,
    db: Annotated[Session, Depends(get_db)],
    current_admin: Annotated[User, Depends(get_current_admin)],
):
    try:
        account = admin_service.block_account(
            db=db,
            account_id=account_id,
        )
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error))

    if account is None:
        raise HTTPException(status_code=404, detail="Account not found")

    db.commit()
    db.refresh(account)

    return account


@router.patch("/accounts/{account_id}/unblock", response_model=AccountResponse)
def unblock_admin_account(
    account_id: int,
    db: Annotated[Session, Depends(get_db)],
    current_admin: Annotated[User, Depends(get_current_admin)],
):
    try:
        account = admin_service.unblock_account(
            db=db,
            account_id=account_id,
        )
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error))

    if account is None:
        raise HTTPException(status_code=404, detail="Account not found")

    db.commit()
    db.refresh(account)

    return account


# ==========================================
# ADMIN ACCOUNT CSV EXPORT
# ==========================================

@router.get("/accounts/export")
def export_admin_accounts(
    db: Annotated[Session, Depends(get_db)],
    current_admin: Annotated[User, Depends(get_current_admin)],
    search: Annotated[str | None, Query(min_length=1, max_length=20)] = None,
    status: AccountStatus | None = None,
):
    accounts = admin_service.export_all_accounts(
        db=db,
        search=search,
        status=status,
    )

    output = StringIO()
    writer = csv.writer(output)

    writer.writerow([
        "Account ID",
        "Account Number",
        "User ID",
        "Account Type",
        "Balance",
        "Status",
        "Created At",
    ])

    for account in accounts:
        writer.writerow([
            account.id,
            safe_csv_text(account.account_number),
            account.user_id,
            account.account_type.value,
            account.balance,
            account.status.value,
            account.created_at.isoformat(),
        ])

    output.seek(0)

    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={
            "Content-Disposition": 'attachment; filename="admin_accounts.csv"'
        },
    )


# ==========================================
# ADMIN ACCOUNT DETAILS
# ==========================================

@router.get("/accounts/{account_id}")
def get_admin_account_details(
    account_id: int,
    db: Annotated[Session, Depends(get_db)],
    current_admin: Annotated[User, Depends(get_current_admin)],
):
    account = admin_service.get_account_details(
        db=db,
        account_id=account_id,
    )

    if account is None:
        raise HTTPException(
            status_code=404,
            detail="Account not found",
        )

    return {
        "account_id": account.id,
        "account_number": account.account_number,
        "user_id": account.user_id,
        "account_type": account.account_type.value,
        "balance": account.balance,
        "status": account.status.value,
        "created_at": account.created_at,
        "owner": {
            "user_id": account.owner.id,
            "full_name": account.owner.full_name,
            "email": account.owner.email,
        },
    }


# ==========================================
# ADMIN TRANSACTION MANAGEMENT
# ==========================================

@router.get(
    "/transactions",
    response_model=AdminTransactionListResponse,
)
def get_admin_transactions(
    db: Annotated[Session, Depends(get_db)],
    current_admin: Annotated[User, Depends(get_current_admin)],
    page: Annotated[int, Query(ge=1)] = 1,
    page_size: Annotated[int, Query(ge=1, le=100)] = 10,
    search: Annotated[str | None, Query(min_length=1, max_length=20)] = None,
    transaction_type: TransactionType | None = None,
    start_date: datetime | None = None,
    end_date: datetime | None = None,
):
    if start_date is not None and start_date.tzinfo is None:
        start_date = start_date.replace(tzinfo=timezone.utc)

    if end_date is not None and end_date.tzinfo is None:
        end_date = end_date.replace(tzinfo=timezone.utc)

    if (
        start_date is not None
        and end_date is not None
        and start_date >= end_date
    ):
        raise HTTPException(
            status_code=400,
            detail="start_date must be earlier than end_date",
        )

    return admin_service.get_all_transactions(
        db=db,
        search=search,
        transaction_type=transaction_type,
        start_date=start_date,
        end_date=end_date,
        page=page,
        page_size=page_size,
    )


# ==========================================
# ADMIN TRANSACTION CSV EXPORT
# ==========================================

@router.get("/transactions/export")
def export_admin_transactions(
    db: Annotated[Session, Depends(get_db)],
    current_admin: Annotated[User, Depends(get_current_admin)],
    search: Annotated[str | None, Query(min_length=1, max_length=20)] = None,
    transaction_type: TransactionType | None = None,
    start_date: datetime | None = None,
    end_date: datetime | None = None,
):
    if start_date is not None and start_date.tzinfo is None:
        start_date = start_date.replace(tzinfo=timezone.utc)

    if end_date is not None and end_date.tzinfo is None:
        end_date = end_date.replace(tzinfo=timezone.utc)

    if (
        start_date is not None
        and end_date is not None
        and start_date >= end_date
    ):
        raise HTTPException(
            status_code=400,
            detail="start_date must be earlier than end_date",
        )

    transactions = admin_service.export_all_transactions(
        db=db,
        search=search,
        transaction_type=transaction_type,
        start_date=start_date,
        end_date=end_date,
    )

    output = StringIO()
    writer = csv.writer(output)

    writer.writerow([
        "Transaction ID",
        "Account ID",
        "Account Number",
        "Transaction Type",
        "Amount",
        "Description",
        "Balance After",
        "Created At",
    ])

    for transaction in transactions:
        writer.writerow([
            transaction.id,
            transaction.account_id,
            safe_csv_text(transaction.account.account_number),
            transaction.transaction_type.value,
            transaction.amount,
            safe_csv_text(transaction.description),
            transaction.balance_after,
            transaction.created_at.isoformat(),
        ])

    output.seek(0)

    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={
            "Content-Disposition": 'attachment; filename="admin_transactions.csv"'
        },
    )


# ==========================================
# ADMIN TRANSACTION DETAILS
# ==========================================

@router.get(
    "/transactions/{transaction_id}",
    response_model=AdminTransactionDetailResponse,
)
def get_admin_transaction_details(
    transaction_id: int,
    db: Annotated[Session, Depends(get_db)],
    current_admin: Annotated[User, Depends(get_current_admin)],
):
    transaction = admin_service.get_transaction_details(
        db=db,
        transaction_id=transaction_id,
    )

    if transaction is None:
        raise HTTPException(
            status_code=404,
            detail="Transaction not found",
        )

    return {
        "id": transaction.id,
        "account_id": transaction.account_id,
        "account_number": transaction.account.account_number,
        "transaction_type": transaction.transaction_type,
        "amount": transaction.amount,
        "description": transaction.description,
        "balance_after": transaction.balance_after,
        "created_at": transaction.created_at,
    }
