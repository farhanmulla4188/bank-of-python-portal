
from uuid import uuid4


def create_customer_and_login(client):
    email = f"account_{uuid4().hex}@example.com"

    register_response = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Account Test Customer",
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

    token = login_response.json()["access_token"]

    return {
        "Authorization": f"Bearer {token}"
    }


def test_customer_can_view_own_accounts(client):
    headers = create_customer_and_login(client)

    response = client.get(
        "/api/v1/accounts/",
        headers=headers,
    )

    assert response.status_code == 200

    data = response.json()

    assert len(data) == 1
    assert data[0]["account_type"] == "savings"
    assert data[0]["balance"] == "0.00"


def test_customer_can_view_own_account_details(client):
    headers = create_customer_and_login(client)

    accounts_response = client.get(
        "/api/v1/accounts/",
        headers=headers,
    )

    account_id = accounts_response.json()[0]["id"]

    response = client.get(
        f"/api/v1/accounts/{account_id}",
        headers=headers,
    )

    assert response.status_code == 200
    assert response.json()["id"] == account_id


def test_customer_cannot_access_another_customer_account(client):
    first_headers = create_customer_and_login(client)
    second_headers = create_customer_and_login(client)

    accounts_response = client.get(
        "/api/v1/accounts/",
        headers=first_headers,
    )

    account_id = accounts_response.json()[0]["id"]

    response = client.get(
        f"/api/v1/accounts/{account_id}",
        headers=second_headers,
    )

    assert response.status_code == 404


def test_unauthenticated_user_cannot_view_accounts(client):
    response = client.get("/api/v1/accounts/")

    assert response.status_code == 401
