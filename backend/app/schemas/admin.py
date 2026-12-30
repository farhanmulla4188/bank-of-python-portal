from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict

from app.models.transaction import TransactionType


class AdminDashboardStatsResponse(BaseModel):
    total_users: int
    total_customers: int
    total_admins: int
    active_users: int
    inactive_users: int
    total_accounts: int
    total_deposits: Decimal
    total_withdrawals: Decimal


class AdminTransactionResponse(BaseModel):
    id: int
    account_id: int
    transaction_type: TransactionType
    amount: Decimal
    description: str | None
    balance_after: Decimal
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class AdminTransactionListResponse(BaseModel):
    items: list[AdminTransactionResponse]
    total: int
    page: int
    page_size: int
    total_pages: int

class AdminTransactionDetailResponse(BaseModel):
    id: int
    account_id: int
    account_number: str
    transaction_type: TransactionType
    amount: Decimal
    description: str | None
    balance_after: Decimal
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)