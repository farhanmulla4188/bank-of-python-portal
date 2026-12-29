
from uuid import uuid4


def create_customer_and_login(client):
    email = f"history_{uuid4().hex}@example.com"

    register_response = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "History Test Customer",
            "email": email,
            "phone": "9876543210",
            "password": "StrongPass123",
        },
    )

    assert register_response.status_code == 201

    login_response = client.post(
        "/api/v1/auth/login",
        json={
            "email": email,
            "password": "StrongPass123",
        },
    )

    assert login_response.status_code == 200

    token = login_response.json()["access_token"]

    return {"Authorization": f"Bearer {token}"}


def create_customer_with_transactions(client):
    email = f"history_{uuid4().hex}@example.com"

    register_response = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "History Test Customer",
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

    # Create two deposits
    for amount in ["5000.00", "3000.00"]:
        response = client.post(
            f"/api/v1/accounts/{account_id}/deposit",
            headers=headers,
            json={"amount": amount},
        )
        assert response.status_code == 201

    # Create one withdrawal
    withdrawal_response = client.post(
        f"/api/v1/accounts/{account_id}/withdraw",
        headers=headers,
        json={"amount": "1000.00"},
    )

    assert withdrawal_response.status_code == 201

    return headers, account_id


def test_customer_can_view_transaction_history(client):
    headers, account_id = create_customer_with_transactions(client)

    response = client.get(
        f"/api/v1/accounts/{account_id}/transactions",
        headers=headers,
    )

    assert response.status_code == 200
    assert len(response.json()) == 3


def test_transaction_history_pagination(client):
    headers, account_id = create_customer_with_transactions(client)

    response = client.get(
        f"/api/v1/accounts/{account_id}/transactions?skip=0&limit=2",
        headers=headers,
    )

    assert response.status_code == 200
    assert len(response.json()) == 2


def test_transaction_history_type_filter(client):
    headers, account_id = create_customer_with_transactions(client)

    response = client.get(
        f"/api/v1/accounts/{account_id}/transactions?transaction_type=deposit",
        headers=headers,
    )

    assert response.status_code == 200
    assert len(response.json()) == 2

    for transaction in response.json():
        assert transaction["transaction_type"] == "deposit"


def test_unauthenticated_user_cannot_view_transaction_history(client):
    response = client.get(
        "/api/v1/accounts/1/transactions"
    )

    assert response.status_code == 401

def test_customer_cannot_view_another_customers_transaction_history(client):
    first_headers = create_customer_and_login(client)
    second_headers = create_customer_and_login(client)

    accounts_response = client.get(
        "/api/v1/accounts/",
        headers=first_headers,
    )

    account_id = accounts_response.json()[0]["id"]

    response = client.get(
        f"/api/v1/accounts/{account_id}/transactions",
        headers=second_headers,
    )

    assert response.status_code == 404
    assert response.json()["detail"] == "Account not found"


def test_invalid_transaction_date_range(client):
    headers = create_customer_and_login(client)

    accounts_response = client.get(
        "/api/v1/accounts/",
        headers=headers,
    )

    account_id = accounts_response.json()[0]["id"]

    response = client.get(
        f"/api/v1/accounts/{account_id}/transactions",
        headers=headers,
        params={
            "start_date": "2026-12-29",
            "end_date": "2026-12-28",
        },
    )

    assert response.status_code == 400
    assert response.json()["detail"] == (
        "Start date cannot be after end date"
    )

def test_transaction_history_invalid_pagination(client):
    headers = create_customer_and_login(client)

    accounts_response = client.get(
        "/api/v1/accounts/",
        headers=headers,
    )

    account_id = accounts_response.json()[0]["id"]

    response = client.get(
        f"/api/v1/accounts/{account_id}/transactions",
        headers=headers,
        params={
            "skip": -1,
            "limit": 200,
        },
    )

    assert response.status_code == 422