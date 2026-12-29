
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.dependencies.auth import get_current_user
from app.models.user import User
from app.schemas.transaction import TransactionCreate, TransactionResponse
from app.services import transaction_service
from app.models.transaction import TransactionType
from datetime import date, datetime, time, timedelta
from zoneinfo import ZoneInfo

router = APIRouter(prefix="/accounts", tags=["Transactions"])


@router.post(
    "/{account_id}/deposit",
    response_model=TransactionResponse,
    status_code=status.HTTP_201_CREATED,
)
def deposit(
    account_id: int,
    data: TransactionCreate,
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
):
    try:
        transaction = transaction_service.deposit_money(
            db=db,
            account_id=account_id,
            current_user=current_user,
            amount=data.amount,
            description=data.description,
        )

        if transaction is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Account not found",
            )

        db.commit()
        db.refresh(transaction)
        return transaction

    except ValueError as exc:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        )

    except SQLAlchemyError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Transaction could not be completed",
        )


@router.post(
    "/{account_id}/withdraw",
    response_model=TransactionResponse,
    status_code=status.HTTP_201_CREATED,
)
def withdraw(
    account_id: int,
    data: TransactionCreate,
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
):
    try:
        transaction = transaction_service.withdraw_money(
            db=db,
            account_id=account_id,
            current_user=current_user,
            amount=data.amount,
            description=data.description,
        )

        if transaction is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Account not found",
            )

        db.commit()
        db.refresh(transaction)
        return transaction

    except ValueError as exc:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        )

    except SQLAlchemyError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Transaction could not be completed",
        )

@router.get(
    "/{account_id}/transactions",
    response_model=list[TransactionResponse],
)



@router.get(
    "/{account_id}/transactions",
    response_model=list[TransactionResponse],
)
def get_transaction_history(
    account_id: int,
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=10, ge=1, le=100),
    transaction_type: TransactionType | None = Query(default=None),
    start_date: date | None = Query(default=None),
    end_date: date | None = Query(default=None),
):
    if start_date and end_date and start_date > end_date:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Start date cannot be after end date",
        )

    india_timezone = ZoneInfo("Asia/Kolkata")

    start_datetime = (
        datetime.combine(start_date, time.min, tzinfo=india_timezone)
        if start_date else None
    )

    end_datetime = (
        datetime.combine(
            end_date + timedelta(days=1),
            time.min,
            tzinfo=india_timezone,
        )
        if end_date else None
    )

    transactions = transaction_service.get_my_transactions(
        db=db,
        account_id=account_id,
        current_user=current_user,
        skip=skip,
        limit=limit,
        transaction_type=transaction_type,
        start_date=start_datetime,
        end_date=end_datetime,
    )

    if transactions is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Account not found",
        )

    return transactions
