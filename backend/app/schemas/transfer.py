
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field

from app.models.transaction import TransactionType


class TransferCreate(BaseModel):
    from_account_number: str = Field(
        min_length=1,
        max_length=20,
    )

    to_account_number: str = Field(
        min_length=1,
        max_length=20,
    )

    amount: Decimal = Field(
        gt=0,
        max_digits=14,
        decimal_places=2,
    )

    description: str | None = Field(
        default=None,
        max_length=255,
    )


class TransferTransactionResponse(BaseModel):
    id: int
    account_id: int
    transaction_type: TransactionType
    amount: Decimal
    description: str | None
    balance_after: Decimal

    model_config = ConfigDict(from_attributes=True)


class TransferResponse(BaseModel):
    message: str
    sender_transaction: TransferTransactionResponse
    receiver_transaction: TransferTransactionResponse
    sender_balance: Decimal
    receiver_balance: Decimal
