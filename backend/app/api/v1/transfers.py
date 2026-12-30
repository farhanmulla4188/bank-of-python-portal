
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.dependencies.auth import get_current_user
from app.models.user import User
from app.schemas.transfer import TransferCreate, TransferResponse
from app.services import transfer_service


router = APIRouter(
    prefix="/transfers",
    tags=["Transfers"],
)


@router.post(
    "/",
    response_model=TransferResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_transfer(
    data: TransferCreate,
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
):
    try:
        result = transfer_service.transfer_money(
            db=db,
            current_user=current_user,
            from_account_number=data.from_account_number,
            to_account_number=data.to_account_number,
            amount=data.amount,
            description=data.description,
        )

        if result is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Sender account not found",
            )

        db.commit()

        db.refresh(result["sender_transaction"])

        return {
            "message": "Money transferred successfully",
            "sender_transaction": result["sender_transaction"],
            "sender_balance": result["sender_balance"],
        }

    except HTTPException:
        db.rollback()
        raise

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
            detail="Transfer could not be completed",
        )
