
from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field

from app.models.transaction import TransactionType


class TransactionCreate(BaseModel):
    amount: Decimal = Field(
        gt=0,
        max_digits=14,
        decimal_places=2,
    )
    description: str | None = Field(
        default=None,
        max_length=255,
    )


class TransactionResponse(BaseModel):
    id: int
    account_id: int
    transaction_type: TransactionType
    amount: Decimal
    description: str | None
    balance_after: Decimal
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)
