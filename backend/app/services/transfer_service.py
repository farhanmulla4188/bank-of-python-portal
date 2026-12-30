
from decimal import Decimal

from sqlalchemy.orm import Session

from app.models.account import AccountStatus
from app.models.transaction import Transaction, TransactionType
from app.models.user import User
from app.repositories import (
    account_repository,
    transaction_repository,
)


def transfer_money(
    db: Session,
    current_user: User,
    from_account_number: str,
    to_account_number: str,
    amount: Decimal,
    description: str | None = None,
):
    # 1. Validate amount
    if amount <= Decimal("0.00"):
        raise ValueError("Transfer amount must be positive")

    if amount != amount.quantize(Decimal("0.01")):
        raise ValueError(
        "Transfer amount cannot have more than 2 decimal places"
    )

    # 2. Prevent same-account transfer
    if from_account_number == to_account_number:
        raise ValueError(
            "Cannot transfer money to the same account"
        )

    # 3. Find sender account
    sender_lookup = account_repository.get_account_by_number(
        db=db,
        account_number=from_account_number,
    )

    if sender_lookup is None:
        return None

    # 4. Verify sender ownership
    if sender_lookup.user_id != current_user.id:
        return None

    # 5. Find receiver account
    receiver_lookup = account_repository.get_account_by_number(
        db=db,
        account_number=to_account_number,
    )

    if receiver_lookup is None:
        raise ValueError("Receiver account not found")

    # 6. Lock both accounts in ascending ID order
    accounts = account_repository.get_accounts_for_transfer(
        db=db,
        account_ids=[
            sender_lookup.id,
            receiver_lookup.id,
        ],
    )

    accounts_by_id = {
        account.id: account
        for account in accounts
    }

    sender = accounts_by_id.get(sender_lookup.id)
    receiver = accounts_by_id.get(receiver_lookup.id)

    if sender is None or receiver is None:
        raise ValueError("Account not found")

    # 7. Recheck ownership after locking
    if sender.user_id != current_user.id:
        return None

    # 8. Validate sender status
    if sender.status != AccountStatus.ACTIVE:
        raise ValueError("Sender account is not active")

    # 9. Validate receiver status
    if receiver.status != AccountStatus.ACTIVE:
        raise ValueError("Receiver account is not active")

    # 10. Check sufficient balance
    if sender.balance < amount:
        raise ValueError("Insufficient account balance")

    # 11. Update both balances
    sender.balance -= amount
    receiver.balance += amount

    # 12. Create sender withdrawal record
    sender_transaction = Transaction(
        account_id=sender.id,
        transaction_type=TransactionType.WITHDRAWAL,
        amount=amount,
        description=(
            description
            or f"Transfer to {receiver.account_number}"
        ),
        balance_after=sender.balance,
    )

    # 13. Create receiver deposit record
    receiver_transaction = Transaction(
        account_id=receiver.id,
        transaction_type=TransactionType.DEPOSIT,
        amount=amount,
        description=(
            description
            or f"Transfer from {sender.account_number}"
        ),
        balance_after=receiver.balance,
    )

    transaction_repository.create_transaction(
        db,
        sender_transaction,
    )

    transaction_repository.create_transaction(
        db,
        receiver_transaction,
    )

    # 14. Flush without committing
    db.flush()

    return {
        "sender_transaction": sender_transaction,
        "receiver_transaction": receiver_transaction,
        "sender_balance": sender.balance,
        "receiver_balance": receiver.balance,
    }
