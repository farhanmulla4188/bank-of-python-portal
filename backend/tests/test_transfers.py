
from sqlalchemy.exc import SQLAlchemyError
from app.models.account import Account, AccountStatus
from uuid import uuid4
# =========================================
# TEST HELPERS
# =========================================

def create_customer_and_get_account(client):
    email = f"transfer_{uuid4().hex}@example.com"

    register_response = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Transfer Test Customer",
            "email": email,
            "phone": "9876543210",
            "password": "TestPassword123",
        },
    )

    assert register_response.status_code == 201

    login_response = client.post(
        "/api/v1/auth/login",
        json={
            "email": email,
            "password": "TestPassword123",
        },
    )

    assert login_response.status_code == 200

    headers = {
        "Authorization": (
            f"Bearer {login_response.json()['access_token']}"
        )
    }

    accounts_response = client.get(
        "/api/v1/accounts/",
        headers=headers,
    )

    assert accounts_response.status_code == 200

    account = accounts_response.json()[0]

    return headers, account


def deposit_money(client, headers, account_id, amount):
    response = client.post(
        f"/api/v1/accounts/{account_id}/deposit",
        headers=headers,
        json={"amount": amount},
    )

    assert response.status_code == 201

    return response


def get_account_balance(client, headers, account_id):
    response = client.get(
        f"/api/v1/accounts/{account_id}",
        headers=headers,
    )

    assert response.status_code == 200

    return response.json()["balance"]


# =========================================
# SUCCESSFUL TRANSFER
# =========================================

def test_successful_transfer(client):
    sender_headers, sender_account = (
        create_customer_and_get_account(client)
    )

    receiver_headers, receiver_account = (
        create_customer_and_get_account(client)
    )

    deposit_money(
        client,
        sender_headers,
        sender_account["id"],
        "5000.00",
    )

    response = client.post(
        "/api/v1/transfers/",
        headers=sender_headers,
        json={
            "from_account_number": sender_account["account_number"],
            "to_account_number": receiver_account["account_number"],
            "amount": "1000.00",
            "description": "Test transfer",
        },
    )

    assert response.status_code == 201

    data = response.json()

    assert data["message"] == "Money transferred successfully"

    assert data["sender_transaction"]["transaction_type"] == "withdrawal"
    assert data["receiver_transaction"]["transaction_type"] == "deposit"

    assert data["sender_transaction"]["amount"] == "1000.00"
    assert data["receiver_transaction"]["amount"] == "1000.00"

    assert data["sender_balance"] == "4000.00"
    assert data["receiver_balance"] == "1000.00"

    assert get_account_balance(
        client,
        sender_headers,
        sender_account["id"],
    ) == "4000.00"

    assert get_account_balance(
        client,
        receiver_headers,
        receiver_account["id"],
    ) == "1000.00"
    # Verify sender transaction history
    sender_history_response = client.get(
        f"/api/v1/accounts/{sender_account['id']}/transactions",
        headers=sender_headers,
    )

    assert sender_history_response.status_code == 200

    sender_history = sender_history_response.json()

    sender_transfer = [
        transaction
        for transaction in sender_history
        if transaction["description"] == "Test transfer"
    ]

    assert len(sender_transfer) == 1
    assert sender_transfer[0]["transaction_type"] == "withdrawal"
    assert sender_transfer[0]["amount"] == "1000.00"
    assert sender_transfer[0]["balance_after"] == "4000.00"

    # Verify receiver transaction history
    receiver_history_response = client.get(
        f"/api/v1/accounts/{receiver_account['id']}/transactions",
        headers=receiver_headers,
    )

    assert receiver_history_response.status_code == 200

    receiver_history = receiver_history_response.json()

    receiver_transfer = [
        transaction
        for transaction in receiver_history
        if transaction["description"] == "Test transfer"
    ]

    assert len(receiver_transfer) == 1
    assert receiver_transfer[0]["transaction_type"] == "deposit"
    assert receiver_transfer[0]["amount"] == "1000.00"
    assert receiver_transfer[0]["balance_after"] == "1000.00"

# =========================================
# INSUFFICIENT BALANCE
# =========================================

def test_transfer_with_insufficient_balance(client):
    sender_headers, sender_account = (
        create_customer_and_get_account(client)
    )

    _, receiver_account = (
        create_customer_and_get_account(client)
    )

    response = client.post(
        "/api/v1/transfers/",
        headers=sender_headers,
        json={
            "from_account_number": sender_account["account_number"],
            "to_account_number": receiver_account["account_number"],
            "amount": "1000.00",
        },
    )

    assert response.status_code == 400

    assert response.json()["detail"] == (
        "Insufficient account balance"
    )

    assert get_account_balance(
        client,
        sender_headers,
        sender_account["id"],
    ) == "0.00"


# =========================================
# SAME ACCOUNT TRANSFER
# =========================================

def test_transfer_to_same_account_rejected(client):
    headers, account = create_customer_and_get_account(client)

    response = client.post(
        "/api/v1/transfers/",
        headers=headers,
        json={
            "from_account_number": account["account_number"],
            "to_account_number": account["account_number"],
            "amount": "100.00",
        },
    )

    assert response.status_code == 400

    assert response.json()["detail"] == (
        "Cannot transfer money to the same account"
    )


# =========================================
# RECEIVER NOT FOUND
# =========================================

def test_transfer_to_nonexistent_account(client):
    headers, sender_account = (
        create_customer_and_get_account(client)
    )

    deposit_money(
        client,
        headers,
        sender_account["id"],
        "2000.00",
    )

    response = client.post(
        "/api/v1/transfers/",
        headers=headers,
        json={
            "from_account_number": sender_account["account_number"],
            "to_account_number": "999999999999",
            "amount": "500.00",
        },
    )

    assert response.status_code == 400

    assert response.json()["detail"] == (
        "Receiver account not found"
    )

    assert get_account_balance(
        client,
        headers,
        sender_account["id"],
    ) == "2000.00"


# =========================================
# OWNERSHIP VALIDATION
# =========================================

def test_customer_cannot_transfer_from_another_customers_account(client):
    first_headers, first_account = (
        create_customer_and_get_account(client)
    )

    second_headers, second_account = (
        create_customer_and_get_account(client)
    )

    response = client.post(
        "/api/v1/transfers/",
        headers=second_headers,
        json={
            "from_account_number": first_account["account_number"],
            "to_account_number": second_account["account_number"],
            "amount": "100.00",
        },
    )

    assert response.status_code == 404

    assert response.json()["detail"] == (
        "Sender account not found"
    )


# =========================================
# AUTHENTICATION VALIDATION
# =========================================

def test_transfer_requires_authentication(client):
    response = client.post(
        "/api/v1/transfers/",
        json={
            "from_account_number": "123456789012",
            "to_account_number": "987654321098",
            "amount": "100.00",
        },
    )

    assert response.status_code == 401


# =========================================
# INVALID AMOUNT
# =========================================

def test_transfer_with_zero_amount_rejected(client):
    headers, sender_account = (
        create_customer_and_get_account(client)
    )

    _, receiver_account = (
        create_customer_and_get_account(client)
    )

    response = client.post(
        "/api/v1/transfers/",
        headers=headers,
        json={
            "from_account_number": sender_account["account_number"],
            "to_account_number": receiver_account["account_number"],
            "amount": "0.00",
        },
    )

    assert response.status_code == 422
# =========================================
# BLOCKED SENDER ACCOUNT
# =========================================

def test_transfer_from_blocked_sender_rejected(client, db_session):
    sender_headers, sender_account = (
        create_customer_and_get_account(client)
    )

    _, receiver_account = (
        create_customer_and_get_account(client)
    )

    deposit_money(
        client,
        sender_headers,
        sender_account["id"],
        "2000.00",
    )

    # Block sender account
    sender = db_session.get(Account, sender_account["id"])
    sender.status = AccountStatus.BLOCKED
    db_session.flush()

    response = client.post(
        "/api/v1/transfers/",
        headers=sender_headers,
        json={
            "from_account_number": sender_account["account_number"],
            "to_account_number": receiver_account["account_number"],
            "amount": "500.00",
        },
    )

    assert response.status_code == 400
    assert response.json()["detail"] == (
        "Sender account is not active"
    )

    assert get_account_balance(
        client,
        sender_headers,
        sender_account["id"],
    ) == "2000.00"

    # =========================================
# BLOCKED RECEIVER ACCOUNT
# =========================================

def test_transfer_to_blocked_receiver_rejected(client, db_session):
    sender_headers, sender_account = (
        create_customer_and_get_account(client)
    )

    receiver_headers, receiver_account = (
        create_customer_and_get_account(client)
    )

    deposit_money(
        client,
        sender_headers,
        sender_account["id"],
        "2000.00",
    )

    # Block receiver account
    receiver = db_session.get(Account, receiver_account["id"])
    receiver.status = AccountStatus.BLOCKED
    db_session.flush()

    response = client.post(
        "/api/v1/transfers/",
        headers=sender_headers,
        json={
            "from_account_number": sender_account["account_number"],
            "to_account_number": receiver_account["account_number"],
            "amount": "500.00",
        },
    )

    assert response.status_code == 400
    assert response.json()["detail"] == (
        "Receiver account is not active"
    )

    # Sender balance must remain unchanged
    assert get_account_balance(
        client,
        sender_headers,
        sender_account["id"],
    ) == "2000.00"

    # Receiver balance must remain unchanged
    assert get_account_balance(
        client,
        receiver_headers,
        receiver_account["id"],
    ) == "0.00"

    # =========================================
# TRANSFER ATOMICITY / ROLLBACK
# =========================================

def test_transfer_rolls_back_when_receiver_transaction_fails(
    client,
    monkeypatch,
):
    from app.services import transfer_service

    sender_headers, sender_account = (
        create_customer_and_get_account(client)
    )

    receiver_headers, receiver_account = (
        create_customer_and_get_account(client)
    )

    deposit_money(
        client,
        sender_headers,
        sender_account["id"],
        "2000.00",
    )

    original_create_transaction = (
        transfer_service.transaction_repository.create_transaction
    )

    call_count = 0

    def simulate_receiver_transaction_failure(db, transaction):
        nonlocal call_count

        call_count += 1

        if call_count == 2:
            raise SQLAlchemyError(
                "Simulated receiver transaction failure"
            )

        return original_create_transaction(db, transaction)

    monkeypatch.setattr(
        transfer_service.transaction_repository,
        "create_transaction",
        simulate_receiver_transaction_failure,
    )

    response = client.post(
        "/api/v1/transfers/",
        headers=sender_headers,
        json={
            "from_account_number": sender_account["account_number"],
            "to_account_number": receiver_account["account_number"],
            "amount": "500.00",
            "description": "Atomicity test",
        },
    )

    assert response.status_code == 500

    assert get_account_balance(
        client,
        sender_headers,
        sender_account["id"],
    ) == "2000.00"

    assert get_account_balance(
        client,
        receiver_headers,
        receiver_account["id"],
    ) == "0.00"

    sender_history = client.get(
        f"/api/v1/accounts/{sender_account['id']}/transactions",
        headers=sender_headers,
    ).json()

    receiver_history = client.get(
        f"/api/v1/accounts/{receiver_account['id']}/transactions",
        headers=receiver_headers,
    ).json()

    assert not any(
        transaction["description"] == "Atomicity test"
        for transaction in sender_history
    )

    assert not any(
        transaction["description"] == "Atomicity test"
        for transaction in receiver_history
    )