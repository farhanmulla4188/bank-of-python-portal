
from uuid import uuid4


def register_customer(client):
    email = f"auth_{uuid4().hex}@example.com"

    response = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Pytest Customer",
            "email": email,
            "phone": "9876543210",
            "password": "TestPassword123",
        },
    )

    assert response.status_code == 201

    return email


def test_register_customer(client):
    email = register_customer(client)

    response = client.post(
        "/api/v1/auth/login",
        json={
            "email": email,
            "password": "TestPassword123",
        },
    )

    assert response.status_code == 200


def test_login_customer(client):
    email = register_customer(client)

    response = client.post(
        "/api/v1/auth/login",
        json={
            "email": email,
            "password": "TestPassword123",
        },
    )

    assert response.status_code == 200

    data = response.json()

    assert "access_token" in data
    assert data["token_type"] == "bearer"


def test_login_with_wrong_password(client):
    email = register_customer(client)

    response = client.post(
        "/api/v1/auth/login",
        json={
            "email": email,
            "password": "WrongPassword123",
        },
    )

    assert response.status_code == 401


def test_access_profile_without_token(client):
    response = client.get("/api/v1/auth/me")

    assert response.status_code == 401


def test_access_profile_with_token(client):
    email = register_customer(client)

    login_response = client.post(
        "/api/v1/auth/login",
        json={
            "email": email,
            "password": "TestPassword123",
        },
    )

    token = login_response.json()["access_token"]

    response = client.get(
        "/api/v1/auth/me",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 200
    assert response.json()["email"] == email
def test_access_profile_with_invalid_token(client):
    headers = {
        "Authorization": "Bearer invalid.jwt.token"
    }

    response = client.get(
        "/api/v1/auth/me",
        headers=headers,
    )

    assert response.status_code == 401
    assert response.json()["detail"] == (
        "Invalid or expired authentication token"
    )


from datetime import datetime, timedelta, timezone

import jwt

from app.core.config import settings


def test_access_profile_with_expired_token(client):
    expired_payload = {
        "sub": "1",
        "exp": datetime.now(timezone.utc) - timedelta(minutes=5),
    }

    token = jwt.encode(
        expired_payload,
        settings.SECRET_KEY,
        algorithm="HS256",
    )

    response = client.get(
        "/api/v1/auth/me",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 401


def test_access_profile_with_tampered_signature(client):
    payload = {
        "sub": "1",
        "exp": datetime.now(timezone.utc) + timedelta(minutes=30),
    }

    token = jwt.encode(
        payload,
        "wrong-secret-key-for-testing-32-bytes-minimum",
        algorithm="HS256",
    )

    response = client.get(
        "/api/v1/auth/me",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 401


def test_access_profile_with_missing_subject_claim(client):
    payload = {
        "exp": datetime.now(timezone.utc) + timedelta(minutes=30),
    }

    token = jwt.encode(
        payload,
        settings.SECRET_KEY,
        algorithm="HS256",
    )

    response = client.get(
        "/api/v1/auth/me",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 401

def test_registered_customer_password_is_hashed(
    client,
    db_session,
):
    from app.core.security import verify_password
    from app.repositories import user_repository

    email = register_customer(client)

    user = user_repository.get_user_by_email(
        db_session,
        email,
    )

    assert user is not None
    assert user.password_hash != "TestPassword123"
    assert verify_password(
        "TestPassword123",
        user.password_hash,
    )