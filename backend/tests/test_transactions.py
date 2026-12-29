
from uuid import uuid4


def create_customer_and_get_account(client):
    email = f"transaction_{uuid4().hex}@example.com"

    register_response = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Transaction Test Customer",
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
        "Authorization": f"Bearer {login_response.json()['access_token']}"
    }

    accounts_response = client.get(
        "/api/v1/accounts/",
        headers=headers,
    )

    assert accounts_response.status_code == 200

    account_id = accounts_response.json()[0]["id"]

    return headers, account_id


def test_successful_deposit(client):
    headers, account_id = create_customer_and_get_account(client)

    response = client.post(
        f"/api/v1/accounts/{account_id}/deposit",
        headers=headers,
        json={
            "amount": "5000.00",
            "description": "Test deposit",
        },
    )

    assert response.status_code == 201

    data = response.json()

    assert data["transaction_type"] == "deposit"
    assert data["amount"] == "5000.00"
    assert data["balance_after"] == "5000.00"


def test_successful_withdrawal(client):
    headers, account_id = create_customer_and_get_account(client)

    deposit_response = client.post(
        f"/api/v1/accounts/{account_id}/deposit",
        headers=headers,
        json={"amount": "5000.00"},
    )

    assert deposit_response.status_code == 201

    response = client.post(
        f"/api/v1/accounts/{account_id}/withdraw",
        headers=headers,
        json={
            "amount": "1000.00",
            "description": "Test withdrawal",
        },
    )

    assert response.status_code == 201

    data = response.json()

    assert data["transaction_type"] == "withdrawal"
    assert data["amount"] == "1000.00"
    assert data["balance_after"] == "4000.00"


def test_withdrawal_with_insufficient_balance(client):
    headers, account_id = create_customer_and_get_account(client)

    response = client.post(
        f"/api/v1/accounts/{account_id}/withdraw",
        headers=headers,
        json={"amount": "1000.00"},
    )

    assert response.status_code == 400
    assert response.json()["detail"] == "Insufficient account balance"


def test_zero_amount_deposit_rejected(client):
    headers, account_id = create_customer_and_get_account(client)

    response = client.post(
        f"/api/v1/accounts/{account_id}/deposit",
        headers=headers,
        json={"amount": "0.00"},
    )

    assert response.status_code == 422


def test_negative_amount_withdrawal_rejected(client):
    headers, account_id = create_customer_and_get_account(client)

    response = client.post(
        f"/api/v1/accounts/{account_id}/withdraw",
        headers=headers,
        json={"amount": "-100.00"},
    )

    assert response.status_code == 422


def test_customer_cannot_deposit_into_another_customers_account(client):
    first_headers, account_id = create_customer_and_get_account(client)

    second_headers, _ = create_customer_and_get_account(client)

    response = client.post(
        f"/api/v1/accounts/{account_id}/deposit",
        headers=second_headers,
        json={"amount": "1000.00"},
    )

    assert response.status_code == 404
