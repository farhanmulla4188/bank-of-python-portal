
import csv
from uuid import uuid4

from app.models.user import User


# =========================================
# TEST HELPERS
# =========================================

def create_customer_and_get_token(client):
    email = f"admin_test_{uuid4().hex}@example.com"

    register_response = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "RBAC Test Customer",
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

    return login_response.json()["access_token"]


def create_admin_and_get_token(db_session, client):
    from app.core.security import hash_password
    from app.models.user import User, UserRole

    admin = User(
        full_name="RBAC Test Admin",
        email=f"admin_{uuid4().hex}@example.com",
        phone="9876543210",
        password_hash=hash_password("AdminPassword123"),
        role=UserRole.ADMIN,
        is_active=True,
    )

    db_session.add(admin)
    db_session.flush()

    login_response = client.post(
        "/api/v1/auth/login",
        json={
            "email": admin.email,
            "password": "AdminPassword123",
        },
    )

    assert login_response.status_code == 200

    return login_response.json()["access_token"]


def create_test_user(db_session, role, is_active):
    from app.core.security import hash_password
    from app.models.user import User

    user = User(
        full_name=f"Filter Test {uuid4().hex[:8]}",
        email=f"filter_{uuid4().hex}@example.com",
        phone="9876543210",
        password_hash=hash_password("TestPassword123"),
        role=role,
        is_active=is_active,
    )

    db_session.add(user)
    db_session.flush()

    return user


def create_test_account(db_session, status=None):
    from decimal import Decimal

    from app.core.security import hash_password
    from app.models.account import Account, AccountStatus, AccountType
    from app.models.user import User, UserRole

    customer = User(
        full_name="Account Test Customer",
        email=f"account_{uuid4().hex}@example.com",
        phone="9876543210",
        password_hash=hash_password("TestPassword123"),
        role=UserRole.CUSTOMER,
        is_active=True,
    )

    db_session.add(customer)
    db_session.flush()

    account = Account(
        user_id=customer.id,
        account_number=f"AC{uuid4().hex[:16]}",
        account_type=AccountType.SAVINGS,
        balance=Decimal("1000.00"),
        status=status or AccountStatus.ACTIVE,
    )

    db_session.add(account)
    db_session.flush()

    return account


# =========================================
# ADMIN USER MANAGEMENT TESTS
# =========================================

def test_admin_users_without_token(client):
    response = client.get("/api/v1/admin/users")
    assert response.status_code == 401


def test_customer_cannot_access_admin_users(client):
    token = create_customer_and_get_token(client)

    response = client.get(
        "/api/v1/admin/users",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 403
    assert response.json()["detail"] == "Admin access required"


def test_admin_can_access_admin_users(client, db_session):
    token = create_admin_and_get_token(db_session, client)

    response = client.get(
        "/api/v1/admin/users",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 200

    users = response.json()

    assert isinstance(users, list)
    assert any(user["role"] == "admin" for user in users)

    for user in users:
        assert "password_hash" not in user


def test_admin_users_default_page_size(client, db_session):
    token = create_admin_and_get_token(db_session, client)

    response = client.get(
        "/api/v1/admin/users",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 200
    assert len(response.json()) <= 10


def test_admin_users_page_one(client, db_session):
    token = create_admin_and_get_token(db_session, client)

    response = client.get(
        "/api/v1/admin/users?page=1&page_size=5",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 200
    assert len(response.json()) <= 5


def test_admin_users_page_two(client, db_session):
    token = create_admin_and_get_token(db_session, client)

    response = client.get(
        "/api/v1/admin/users?page=2&page_size=5",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 200
    assert len(response.json()) <= 5


def test_admin_users_invalid_page(client, db_session):
    token = create_admin_and_get_token(db_session, client)

    response = client.get(
        "/api/v1/admin/users?page=0",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 422


def test_admin_users_invalid_page_size(client, db_session):
    token = create_admin_and_get_token(db_session, client)

    response = client.get(
        "/api/v1/admin/users?page_size=101",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 422


def test_admin_search_by_name(client, db_session):
    token = create_admin_and_get_token(db_session, client)

    response = client.get(
        "/api/v1/admin/users?search=RBAC%20Test%20Admin",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 200

    users = response.json()

    assert len(users) == 1
    assert users[0]["full_name"] == "RBAC Test Admin"


def test_admin_search_by_email(client, db_session):
    from app.core.security import hash_password
    from app.models.user import User, UserRole

    token = create_admin_and_get_token(db_session, client)

    email = f"search_test_{uuid4().hex}@example.com"

    user = User(
        full_name="Search Email Customer",
        email=email,
        phone="9876543210",
        password_hash=hash_password("TestPassword123"),
        role=UserRole.CUSTOMER,
        is_active=True,
    )

    db_session.add(user)
    db_session.flush()

    response = client.get(
        f"/api/v1/admin/users?search={email}",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 200

    users = response.json()

    assert len(users) == 1
    assert users[0]["email"] == email


def test_admin_search_is_case_insensitive(client, db_session):
    token = create_admin_and_get_token(db_session, client)

    response = client.get(
        "/api/v1/admin/users?search=rbac%20test%20admin",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 200

    users = response.json()

    assert len(users) == 1
    assert users[0]["full_name"] == "RBAC Test Admin"


def test_admin_search_with_pagination(client, db_session):
    token = create_admin_and_get_token(db_session, client)

    response = client.get(
        "/api/v1/admin/users?search=RBAC&page=1&page_size=5",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 200
    assert len(response.json()) <= 5


def test_admin_empty_search(client, db_session):
    token = create_admin_and_get_token(db_session, client)

    response = client.get(
        "/api/v1/admin/users?search=",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 422


def test_admin_filter_by_customer_role(client, db_session):
    from app.models.user import UserRole

    token = create_admin_and_get_token(db_session, client)

    create_test_user(db_session, UserRole.CUSTOMER, True)

    response = client.get(
        "/api/v1/admin/users?role=customer",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 200

    users = response.json()

    assert len(users) >= 1
    assert all(user["role"] == "customer" for user in users)


def test_admin_filter_by_admin_role(client, db_session):
    from app.models.user import UserRole

    token = create_admin_and_get_token(db_session, client)

    response = client.get(
        "/api/v1/admin/users?role=admin",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 200

    users = response.json()

    assert len(users) >= 1
    assert all(user["role"] == "admin" for user in users)


def test_admin_filter_by_active_status(client, db_session):
    from app.models.user import UserRole

    token = create_admin_and_get_token(db_session, client)

    create_test_user(db_session, UserRole.CUSTOMER, True)

    response = client.get(
        "/api/v1/admin/users?is_active=true",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 200

    users = response.json()

    assert len(users) >= 1
    assert all(user["is_active"] is True for user in users)


def test_admin_filter_by_inactive_status(client, db_session):
    from app.models.user import UserRole

    token = create_admin_and_get_token(db_session, client)

    create_test_user(db_session, UserRole.CUSTOMER, False)

    response = client.get(
        "/api/v1/admin/users?is_active=false",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 200

    users = response.json()

    assert len(users) >= 1
    assert all(user["is_active"] is False for user in users)


def test_admin_invalid_role_filter(client, db_session):
    token = create_admin_and_get_token(db_session, client)

    response = client.get(
        "/api/v1/admin/users?role=manager",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 422


def test_admin_combined_filters(client, db_session):
    from app.models.user import UserRole

    token = create_admin_and_get_token(db_session, client)

    create_test_user(db_session, UserRole.CUSTOMER, True)
    create_test_user(db_session, UserRole.CUSTOMER, False)
    create_test_user(db_session, UserRole.ADMIN, True)

    response = client.get(
        "/api/v1/admin/users"
        "?role=customer&is_active=true&page=1&page_size=5",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 200

    users = response.json()

    assert len(users) <= 5

    for user in users:
        assert user["role"] == "customer"
        assert user["is_active"] is True


# =========================================
# ADMIN DASHBOARD TESTS
# =========================================

def test_admin_dashboard_stats_without_token(client):
    response = client.get("/api/v1/admin/dashboard/stats")
    assert response.status_code == 401


def test_customer_cannot_access_admin_dashboard_stats(client):
    token = create_customer_and_get_token(client)

    response = client.get(
        "/api/v1/admin/dashboard/stats",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 403
    assert response.json()["detail"] == "Admin access required"


def test_admin_can_access_dashboard_stats(client, db_session):
    token = create_admin_and_get_token(db_session, client)

    response = client.get(
        "/api/v1/admin/dashboard/stats",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 200

    data = response.json()

    expected_fields = [
        "total_users",
        "total_customers",
        "total_admins",
        "active_users",
        "inactive_users",
        "total_accounts",
        "total_deposits",
        "total_withdrawals",
    ]

    for field in expected_fields:
        assert field in data


def test_admin_dashboard_stats_calculations(client, db_session):
    from decimal import Decimal

    from app.core.security import hash_password
    from app.models.account import Account, AccountType, AccountStatus
    from app.models.transaction import Transaction, TransactionType
    from app.models.user import User, UserRole

    token = create_admin_and_get_token(db_session, client)

    customer = User(
        full_name="Dashboard Test Customer",
        email=f"dashboard_{uuid4().hex}@example.com",
        phone="9876543210",
        password_hash=hash_password("TestPassword123"),
        role=UserRole.CUSTOMER,
        is_active=True,
    )

    db_session.add(customer)
    db_session.flush()

    account = Account(
        user_id=customer.id,
        account_number=f"DB{uuid4().hex[:16]}",
        account_type=AccountType.SAVINGS,
        balance=Decimal("1250.00"),
        status=AccountStatus.ACTIVE,
    )

    db_session.add(account)
    db_session.flush()

    deposit = Transaction(
        account_id=account.id,
        transaction_type=TransactionType.DEPOSIT,
        amount=Decimal("1500.00"),
        description="Test deposit",
        balance_after=Decimal("1500.00"),
    )

    withdrawal = Transaction(
        account_id=account.id,
        transaction_type=TransactionType.WITHDRAWAL,
        amount=Decimal("250.00"),
        description="Test withdrawal",
        balance_after=Decimal("1250.00"),
    )

    db_session.add_all([deposit, withdrawal])
    db_session.flush()

    response = client.get(
        "/api/v1/admin/dashboard/stats",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 200

    data = response.json()

    assert data["total_users"] == 2
    assert data["total_customers"] == 1
    assert data["total_admins"] == 1
    assert data["active_users"] == 2
    assert data["inactive_users"] == 0
    assert data["total_accounts"] == 1
    assert Decimal(data["total_deposits"]) == Decimal("1500.00")
    assert Decimal(data["total_withdrawals"]) == Decimal("250.00")


# =========================================
# ADMIN USER ACTIVATION / DEACTIVATION TESTS
# =========================================

def test_admin_can_deactivate_customer(client, db_session):
    admin_token = create_admin_and_get_token(db_session, client)
    customer_token = create_customer_and_get_token(client)

    customer_response = client.get(
        "/api/v1/accounts",
        headers={"Authorization": f"Bearer {customer_token}"},
    )

    assert customer_response.status_code == 200

    customer = (
        db_session.query(User)
        .filter(User.email.like("admin_test_%"))
        .order_by(User.id.desc())
        .first()
    )

    assert customer is not None

    response = client.patch(
        f"/api/v1/admin/users/{customer.id}/deactivate",
        headers={"Authorization": f"Bearer {admin_token}"},
    )

    assert response.status_code == 200
    assert response.json()["is_active"] is False


def test_admin_can_activate_inactive_customer(client, db_session):
    from app.models.user import UserRole

    token = create_admin_and_get_token(db_session, client)

    customer = User(
        full_name="Inactive Customer",
        email=f"inactive_{uuid4().hex}@example.com",
        phone="9876543210",
        password_hash="unused_hash",
        role=UserRole.CUSTOMER,
        is_active=False,
    )

    db_session.add(customer)
    db_session.flush()

    response = client.patch(
        f"/api/v1/admin/users/{customer.id}/activate",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 200
    assert response.json()["is_active"] is True


def test_admin_cannot_deactivate_own_account(client, db_session):
    token = create_admin_and_get_token(db_session, client)

    admin = (
        db_session.query(User)
        .filter(User.role == "admin")
        .first()
    )

    response = client.patch(
        f"/api/v1/admin/users/{admin.id}/deactivate",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 400
    assert response.json()["detail"] == (
        "Admin cannot deactivate their own account"
    )


def test_customer_cannot_deactivate_users(client):
    customer_token = create_customer_and_get_token(client)

    response = client.patch(
        "/api/v1/admin/users/1/deactivate",
        headers={"Authorization": f"Bearer {customer_token}"},
    )

    assert response.status_code == 403


def test_admin_deactivate_user_not_found(client, db_session):
    token = create_admin_and_get_token(db_session, client)

    response = client.patch(
        "/api/v1/admin/users/999999/deactivate",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 404
    assert response.json()["detail"] == "User not found"


def test_deactivated_user_cannot_use_old_token(client, db_session):
    admin_token = create_admin_and_get_token(db_session, client)
    customer_token = create_customer_and_get_token(client)

    customer = (
        db_session.query(User)
        .filter(User.email.like("admin_test_%"))
        .order_by(User.id.desc())
        .first()
    )

    assert customer is not None

    deactivate_response = client.patch(
        f"/api/v1/admin/users/{customer.id}/deactivate",
        headers={"Authorization": f"Bearer {admin_token}"},
    )

    assert deactivate_response.status_code == 200

    accounts_response = client.get(
        "/api/v1/accounts",
        headers={"Authorization": f"Bearer {customer_token}"},
    )

    assert accounts_response.status_code == 401


# =========================================
# ADMIN ACCOUNT LISTING TESTS
# =========================================

def test_admin_accounts_without_token(client):
    response = client.get("/api/v1/admin/accounts")

    assert response.status_code == 401


def test_customer_cannot_access_admin_accounts(client):
    token = create_customer_and_get_token(client)

    response = client.get(
        "/api/v1/admin/accounts",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 403


def test_admin_can_access_all_accounts(client, db_session):
    token = create_admin_and_get_token(db_session, client)
    account = create_test_account(db_session)

    response = client.get(
        "/api/v1/admin/accounts",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 200

    accounts = response.json()

    assert any(
        item["id"] == account.id
        for item in accounts
    )


def test_admin_filter_accounts_by_status(client, db_session):
    from app.models.account import AccountStatus

    token = create_admin_and_get_token(db_session, client)

    create_test_account(db_session, AccountStatus.ACTIVE)
    create_test_account(db_session, AccountStatus.BLOCKED)

    response = client.get(
        "/api/v1/admin/accounts?status=blocked",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 200

    accounts = response.json()

    assert len(accounts) >= 1
    assert all(
        account["status"] == "blocked"
        for account in accounts
    )


def test_admin_search_account_number(client, db_session):
    token = create_admin_and_get_token(db_session, client)
    account = create_test_account(db_session)

    response = client.get(
        f"/api/v1/admin/accounts?search={account.account_number}",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 200

    accounts = response.json()

    assert len(accounts) == 1
    assert accounts[0]["account_number"] == account.account_number


# =========================================
# ADMIN ACCOUNT PAGINATION TESTS
# =========================================

def test_admin_accounts_pagination_page_one_and_two(client, db_session):
    token = create_admin_and_get_token(db_session, client)

    created_accounts = [
        create_test_account(db_session)
        for _ in range(3)
    ]

    expected_ids = sorted(
        [account.id for account in created_accounts],
        reverse=True,
    )

    headers = {"Authorization": f"Bearer {token}"}

    # Page 1: first two accounts
    page_one_response = client.get(
        "/api/v1/admin/accounts?page=1&page_size=2",
        headers=headers,
    )

    assert page_one_response.status_code == 200

    page_one_accounts = page_one_response.json()

    assert len(page_one_accounts) == 2
    assert [account["id"] for account in page_one_accounts] == expected_ids[:2]

    # Page 2: remaining account
    page_two_response = client.get(
        "/api/v1/admin/accounts?page=2&page_size=2",
        headers=headers,
    )

    assert page_two_response.status_code == 200

    page_two_accounts = page_two_response.json()

    assert len(page_two_accounts) == 1
    assert [account["id"] for account in page_two_accounts] == expected_ids[2:]


def test_admin_accounts_pagination_respects_page_size(client, db_session):
    token = create_admin_and_get_token(db_session, client)

    for _ in range(3):
        create_test_account(db_session)

    response = client.get(
        "/api/v1/admin/accounts?page=1&page_size=1",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 200
    assert len(response.json()) == 1


def test_admin_accounts_pagination_rejects_invalid_page(client, db_session):
    token = create_admin_and_get_token(db_session, client)

    response = client.get(
        "/api/v1/admin/accounts?page=0",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 422


def test_admin_accounts_pagination_rejects_large_page_size(client, db_session):
    token = create_admin_and_get_token(db_session, client)

    response = client.get(
        "/api/v1/admin/accounts?page_size=101",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 422

# =========================================
# ADMIN ACCOUNT BLOCK / UNBLOCK TESTS
# =========================================

def test_admin_can_block_active_account(client, db_session):
    from decimal import Decimal
    from app.models.account import AccountStatus

    token = create_admin_and_get_token(db_session, client)
    account = create_test_account(db_session)

    response = client.patch(
        f"/api/v1/admin/accounts/{account.id}/block",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 200
    assert response.json()["status"] == "blocked"
    assert Decimal(response.json()["balance"]) == Decimal("1000.00")


def test_admin_cannot_block_already_blocked_account(client, db_session):
    from app.models.account import AccountStatus

    token = create_admin_and_get_token(db_session, client)
    account = create_test_account(
        db_session,
        AccountStatus.BLOCKED,
    )

    response = client.patch(
        f"/api/v1/admin/accounts/{account.id}/block",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 400
    assert response.json()["detail"] == "Account is already blocked"


def test_admin_can_unblock_blocked_account(client, db_session):
    from decimal import Decimal
    from app.models.account import AccountStatus

    token = create_admin_and_get_token(db_session, client)
    account = create_test_account(
        db_session,
        AccountStatus.BLOCKED,
    )

    response = client.patch(
        f"/api/v1/admin/accounts/{account.id}/unblock",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 200
    assert response.json()["status"] == "active"
    assert Decimal(response.json()["balance"]) == Decimal("1000.00")


def test_admin_cannot_unblock_active_account(client, db_session):
    token = create_admin_and_get_token(db_session, client)
    account = create_test_account(db_session)

    response = client.patch(
        f"/api/v1/admin/accounts/{account.id}/unblock",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 400
    assert response.json()["detail"] == "Account is already active"


def test_admin_cannot_block_closed_account(client, db_session):
    from app.models.account import AccountStatus

    token = create_admin_and_get_token(db_session, client)
    account = create_test_account(
        db_session,
        AccountStatus.CLOSED,
    )

    response = client.patch(
        f"/api/v1/admin/accounts/{account.id}/block",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 400
    assert response.json()["detail"] == "Closed account cannot be blocked"


def test_admin_cannot_unblock_closed_account(client, db_session):
    from app.models.account import AccountStatus

    token = create_admin_and_get_token(db_session, client)
    account = create_test_account(
        db_session,
        AccountStatus.CLOSED,
    )

    response = client.patch(
        f"/api/v1/admin/accounts/{account.id}/unblock",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 400
    assert response.json()["detail"] == "Closed account cannot be unblocked"


def test_customer_cannot_block_account(client, db_session):
    token = create_customer_and_get_token(client)
    account = create_test_account(db_session)

    response = client.patch(
        f"/api/v1/admin/accounts/{account.id}/block",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 403


def test_customer_cannot_unblock_account(client, db_session):
    token = create_customer_and_get_token(client)

    from app.models.account import AccountStatus

    account = create_test_account(
        db_session,
        AccountStatus.BLOCKED,
    )

    response = client.patch(
        f"/api/v1/admin/accounts/{account.id}/unblock",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 403


def test_block_account_without_token(client, db_session):
    account = create_test_account(db_session)

    response = client.patch(
        f"/api/v1/admin/accounts/{account.id}/block",
    )

    assert response.status_code == 401


def test_unblock_account_without_token(client, db_session):
    from app.models.account import AccountStatus

    account = create_test_account(
        db_session,
        AccountStatus.BLOCKED,
    )

    response = client.patch(
        f"/api/v1/admin/accounts/{account.id}/unblock",
    )

    assert response.status_code == 401


def test_admin_block_account_not_found(client, db_session):
    token = create_admin_and_get_token(db_session, client)

    response = client.patch(
        "/api/v1/admin/accounts/999999/block",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 404
    assert response.json()["detail"] == "Account not found"


def test_admin_unblock_account_not_found(client, db_session):
    token = create_admin_and_get_token(db_session, client)

    response = client.patch(
        "/api/v1/admin/accounts/999999/unblock",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 404
    assert response.json()["detail"] == "Account not found"

# =========================================
# ADMIN TRANSACTION MANAGEMENT TESTS
# =========================================

def create_test_transaction(
    db_session,
    account_id,
    transaction_type,
    amount,
    created_at=None,
):
    from app.models.transaction import Transaction

    transaction = Transaction(
        account_id=account_id,
        transaction_type=transaction_type,
        amount=amount,
        description=f"Test {transaction_type.value}",
        balance_after=amount,
        created_at=created_at,
    )

    db_session.add(transaction)
    db_session.flush()

    return transaction


def test_admin_transactions_without_token(client):
    response = client.get("/api/v1/admin/transactions")

    assert response.status_code == 401


def test_customer_cannot_access_admin_transactions(client):
    token = create_customer_and_get_token(client)

    response = client.get(
        "/api/v1/admin/transactions",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 403


def test_admin_can_access_all_transactions(client, db_session):
    from decimal import Decimal
    from app.models.transaction import TransactionType

    token = create_admin_and_get_token(db_session, client)
    account = create_test_account(db_session)

    transaction = create_test_transaction(
        db_session,
        account.id,
        TransactionType.DEPOSIT,
        Decimal("500.00"),
    )

    response = client.get(
        "/api/v1/admin/transactions",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 200

    data = response.json()

    assert data["total"] == 1
    assert len(data["items"]) == 1
    assert data["items"][0]["id"] == transaction.id
    assert data["items"][0]["account_id"] == account.id
    assert data["items"][0]["transaction_type"] == "deposit"
    assert data["items"][0]["amount"] == "500.00"


def test_admin_filter_transactions_by_type(client, db_session):
    from decimal import Decimal
    from app.models.transaction import TransactionType

    token = create_admin_and_get_token(db_session, client)
    account = create_test_account(db_session)

    create_test_transaction(
        db_session,
        account.id,
        TransactionType.DEPOSIT,
        Decimal("500.00"),
    )

    create_test_transaction(
        db_session,
        account.id,
        TransactionType.WITHDRAWAL,
        Decimal("100.00"),
    )

    response = client.get(
        "/api/v1/admin/transactions?transaction_type=deposit",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 200

    data = response.json()

    assert data["total"] == 1
    assert all(
        item["transaction_type"] == "deposit"
        for item in data["items"]
    )


def test_admin_search_transactions_by_account_number(client, db_session):
    from decimal import Decimal
    from app.models.transaction import TransactionType

    token = create_admin_and_get_token(db_session, client)
    account = create_test_account(db_session)

    create_test_transaction(
        db_session,
        account.id,
        TransactionType.DEPOSIT,
        Decimal("750.00"),
    )

    response = client.get(
        f"/api/v1/admin/transactions?search={account.account_number}",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 200

    data = response.json()

    assert data["total"] == 1
    assert data["items"][0]["account_id"] == account.id


def test_admin_transactions_pagination(client, db_session):
    from decimal import Decimal
    from app.models.transaction import TransactionType

    token = create_admin_and_get_token(db_session, client)
    account = create_test_account(db_session)

    create_test_transaction(
        db_session,
        account.id,
        TransactionType.DEPOSIT,
        Decimal("100.00"),
    )

    create_test_transaction(
        db_session,
        account.id,
        TransactionType.DEPOSIT,
        Decimal("200.00"),
    )

    response = client.get(
        "/api/v1/admin/transactions?page=1&page_size=1",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 200

    data = response.json()

    assert len(data["items"]) == 1
    assert data["total"] == 2
    assert data["page"] == 1
    assert data["page_size"] == 1
    assert data["total_pages"] == 2


def test_admin_transactions_date_range(client, db_session):
    from datetime import datetime, timezone
    from decimal import Decimal
    from app.models.transaction import TransactionType

    token = create_admin_and_get_token(db_session, client)
    account = create_test_account(db_session)

    create_test_transaction(
        db_session,
        account.id,
        TransactionType.DEPOSIT,
        Decimal("100.00"),
        datetime(2026, 12, 28, 10, 0, tzinfo=timezone.utc),
    )

    create_test_transaction(
        db_session,
        account.id,
        TransactionType.DEPOSIT,
        Decimal("200.00"),
        datetime(2026, 12, 29, 10, 0, tzinfo=timezone.utc),
    )

    response = client.get(
        "/api/v1/admin/transactions",
        params={
            "start_date": "2026-12-29T00:00:00Z",
            "end_date": "2026-12-30T00:00:00Z",
        },
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 200

    data = response.json()

    assert data["total"] == 1
    assert data["items"][0]["amount"] == "200.00"


def test_admin_transactions_invalid_date_range(client, db_session):
    token = create_admin_and_get_token(db_session, client)

    response = client.get(
        "/api/v1/admin/transactions",
        params={
            "start_date": "2026-12-30T00:00:00Z",
            "end_date": "2026-12-29T00:00:00Z",
        },
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 400
    assert response.json()["detail"] == (
        "start_date must be earlier than end_date"
    )

# =========================================
# ADMIN TRANSACTION DETAILS TESTS
# =========================================

def test_admin_can_get_transaction_details(client, db_session):
    from decimal import Decimal

    from app.models.transaction import Transaction, TransactionType

    token = create_admin_and_get_token(db_session, client)
    account = create_test_account(db_session)

    transaction = Transaction(
        account_id=account.id,
        transaction_type=TransactionType.DEPOSIT,
        amount=Decimal("500.00"),
        description="Admin details test",
        balance_after=Decimal("1500.00"),
    )

    db_session.add(transaction)
    db_session.flush()

    response = client.get(
        f"/api/v1/admin/transactions/{transaction.id}",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 200

    data = response.json()

    assert data["id"] == transaction.id
    assert data["account_id"] == account.id
    assert data["account_number"] == account.account_number
    assert data["transaction_type"] == "deposit"
    assert Decimal(data["amount"]) == Decimal("500.00")
    assert data["description"] == "Admin details test"
    assert Decimal(data["balance_after"]) == Decimal("1500.00")


def test_admin_transaction_details_not_found(client, db_session):
    token = create_admin_and_get_token(db_session, client)

    response = client.get(
        "/api/v1/admin/transactions/999999",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 404
    assert response.json()["detail"] == "Transaction not found"


def test_customer_cannot_get_admin_transaction_details(client, db_session):
    token = create_customer_and_get_token(client)

    response = client.get(
        "/api/v1/admin/transactions/1",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 403


def test_admin_transaction_details_without_token(client):
    response = client.get(
        "/api/v1/admin/transactions/1",
    )

    assert response.status_code == 401

# =========================================
# ADMIN TRANSACTION CSV EXPORT TESTS
# =========================================

def test_admin_can_export_transactions_csv(client, db_session):
    from decimal import Decimal
    import csv

    from app.models.transaction import TransactionType

    token = create_admin_and_get_token(db_session, client)
    account = create_test_account(db_session)

    create_test_transaction(
        db_session,
        account.id,
        TransactionType.DEPOSIT,
        Decimal("500.00"),
    )

    create_test_transaction(
        db_session,
        account.id,
        TransactionType.WITHDRAWAL,
        Decimal("100.00"),
    )

    response = client.get(
        "/api/v1/admin/transactions/export",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 200
    assert "text/csv" in response.headers["content-type"]
    assert "attachment" in response.headers["content-disposition"]

    rows = list(csv.reader(response.text.splitlines()))

    assert rows[0] == [
        "Transaction ID",
        "Account ID",
        "Account Number",
        "Transaction Type",
        "Amount",
        "Description",
        "Balance After",
        "Created At",
    ]

    assert len(rows) == 3
    assert all(row[2] == account.account_number for row in rows[1:])


def test_admin_export_filter_by_transaction_type(client, db_session):
    from decimal import Decimal

    from app.models.transaction import TransactionType

    token = create_admin_and_get_token(db_session, client)
    account = create_test_account(db_session)

    create_test_transaction(
        db_session, account.id,
        TransactionType.DEPOSIT, Decimal("500.00"),
    )

    create_test_transaction(
        db_session, account.id,
        TransactionType.WITHDRAWAL, Decimal("100.00"),
    )

    response = client.get(
        "/api/v1/admin/transactions/export",
        params={"transaction_type": "deposit"},
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 200

    rows = response.text.splitlines()

    assert len(rows) == 2
    assert "deposit" in rows[1]
    assert "withdrawal" not in response.text


def test_admin_export_search_by_account_number(client, db_session):
    from decimal import Decimal

    from app.models.transaction import TransactionType

    token = create_admin_and_get_token(db_session, client)
    account = create_test_account(db_session)

    create_test_transaction(
        db_session,
        account.id,
        TransactionType.DEPOSIT,
        Decimal("750.00"),
    )

    response = client.get(
        "/api/v1/admin/transactions/export",
        params={"search": account.account_number},
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 200

    rows = response.text.splitlines()

    assert len(rows) == 2
    assert account.account_number in rows[1]


def test_admin_export_transactions_date_range(client, db_session):
    from datetime import datetime, timezone
    from decimal import Decimal

    from app.models.transaction import TransactionType

    token = create_admin_and_get_token(db_session, client)
    account = create_test_account(db_session)

    create_test_transaction(
        db_session,
        account.id,
        TransactionType.DEPOSIT,
        Decimal("100.00"),
        datetime(2026, 12, 28, 10, 0, tzinfo=timezone.utc),
    )

    create_test_transaction(
        db_session,
        account.id,
        TransactionType.DEPOSIT,
        Decimal("200.00"),
        datetime(2026, 12, 29, 10, 0, tzinfo=timezone.utc),
    )

    response = client.get(
        "/api/v1/admin/transactions/export",
        params={
            "start_date": "2026-12-29T00:00:00Z",
            "end_date": "2026-12-30T00:00:00Z",
        },
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 200

    rows = response.text.splitlines()

    assert len(rows) == 2
    assert "200.00" in rows[1]
    assert "100.00" not in response.text


def test_admin_export_invalid_date_range(client, db_session):
    token = create_admin_and_get_token(db_session, client)

    response = client.get(
        "/api/v1/admin/transactions/export",
        params={
            "start_date": "2026-12-30T00:00:00Z",
            "end_date": "2026-12-29T00:00:00Z",
        },
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 400

    assert response.json()["detail"] == (
        "start_date must be earlier than end_date"
    )


def test_customer_cannot_export_admin_transactions(client):
    token = create_customer_and_get_token(client)

    response = client.get(
        "/api/v1/admin/transactions/export",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 403


def test_admin_export_without_token(client):
    response = client.get(
        "/api/v1/admin/transactions/export",
    )

    assert response.status_code == 401

# =========================================
# ADMIN ACCOUNT DETAILS TESTS
# =========================================

def test_admin_can_get_account_details(client, db_session):
    from decimal import Decimal

    token = create_admin_and_get_token(db_session, client)
    account = create_test_account(db_session)

    response = client.get(
        f"/api/v1/admin/accounts/{account.id}",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 200

    data = response.json()

    assert data["account_id"] == account.id
    assert data["account_number"] == account.account_number
    assert data["user_id"] == account.user_id
    assert data["account_type"] == "savings"
    assert Decimal(data["balance"]) == Decimal("1000.00")
    assert data["status"] == "active"

    assert data["owner"]["user_id"] == account.owner.id
    assert data["owner"]["full_name"] == account.owner.full_name
    assert data["owner"]["email"] == account.owner.email


def test_admin_account_details_not_found(client, db_session):
    token = create_admin_and_get_token(db_session, client)

    response = client.get(
        "/api/v1/admin/accounts/999999",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 404
    assert response.json()["detail"] == "Account not found"


def test_customer_cannot_get_admin_account_details(client, db_session):
    token = create_customer_and_get_token(client)
    account = create_test_account(db_session)

    response = client.get(
        f"/api/v1/admin/accounts/{account.id}",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 403


def test_admin_account_details_without_token(client, db_session):
    account = create_test_account(db_session)

    response = client.get(
        f"/api/v1/admin/accounts/{account.id}",
    )

    assert response.status_code == 401

# =========================================
# ADMIN USER DETAILS TESTS
# =========================================

def test_admin_can_get_user_details(client, db_session):
    token = create_admin_and_get_token(db_session, client)
    account = create_test_account(db_session)
    user = account.owner

    response = client.get(
        f"/api/v1/admin/users/{user.id}",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 200

    data = response.json()

    assert data["user_id"] == user.id
    assert data["full_name"] == user.full_name
    assert data["email"] == user.email
    assert data["phone"] == user.phone
    assert data["role"] == "customer"
    assert data["is_active"] is True

    assert len(data["accounts"]) == 1

    account_data = data["accounts"][0]

    assert account_data["account_id"] == account.id
    assert account_data["account_number"] == account.account_number
    assert account_data["account_type"] == "savings"
    assert account_data["status"] == "active"

    # Password security check
    assert "password_hash" not in data
    assert "password" not in data


def test_admin_user_details_not_found(client, db_session):
    token = create_admin_and_get_token(db_session, client)

    response = client.get(
        "/api/v1/admin/users/999999",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 404
    assert response.json()["detail"] == "User not found"


def test_customer_cannot_get_admin_user_details(client, db_session):
    token = create_customer_and_get_token(client)
    account = create_test_account(db_session)
    user = account.owner

    response = client.get(
        f"/api/v1/admin/users/{user.id}",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 403


def test_admin_user_details_without_token(client, db_session):
    account = create_test_account(db_session)
    user = account.owner

    response = client.get(
        f"/api/v1/admin/users/{user.id}",
    )

    assert response.status_code == 401

def test_safe_csv_text_prevents_formula_injection():
    from app.api.v1.admin import safe_csv_text

    assert safe_csv_text("=SUM(A1:A2)") == "'=SUM(A1:A2)"
    assert safe_csv_text("+12345") == "'+12345"
    assert safe_csv_text("-12345") == "'-12345"
    assert safe_csv_text("@SUM(A1)") == "'@SUM(A1)"

    assert safe_csv_text("Normal transaction") == "Normal transaction"
    assert safe_csv_text(None) == ""


def test_safe_csv_text_detects_formula_after_whitespace():
    from app.api.v1.admin import safe_csv_text

    assert safe_csv_text("  =SUM(A1:A2)") == "'  =SUM(A1:A2)"
    assert safe_csv_text("\t@SUM(A1)") == "'\t@SUM(A1)"


def test_admin_transaction_csv_export_sanitizes_formula_injection(
    client, db_session
):
    import csv
    from decimal import Decimal

    from app.models.transaction import TransactionType

    token = create_admin_and_get_token(db_session, client)
    account = create_test_account(db_session)

    transaction = create_test_transaction(
        db_session,
        account.id,
        TransactionType.DEPOSIT,
        Decimal("500.00"),
    )

    transaction.description = "=HYPERLINK(\"https://example.com\",\"Click\")"
    db_session.flush()

    response = client.get(
        "/api/v1/admin/transactions/export",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 200

    rows = list(csv.reader(response.text.splitlines()))

    # Description is the sixth CSV column (index 5).
    assert rows[1][5] == (
        "'=HYPERLINK(\"https://example.com\",\"Click\")"
    )
# =========================================
# ADMIN ACCOUNT CSV EXPORT TESTS
# =========================================

def test_admin_accounts_csv_export_returns_all_accounts(client, db_session):
    token = create_admin_and_get_token(db_session, client)

    created_accounts = [
        create_test_account(db_session)
        for _ in range(15)
    ]

    expected_account_numbers = {
        account.account_number
        for account in created_accounts
    }

    response = client.get(
        "/api/v1/admin/accounts/export",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 200
    assert "text/csv" in response.headers["content-type"]
    assert 'filename="admin_accounts.csv"' in response.headers["content-disposition"]

    rows = list(csv.reader(response.text.splitlines()))

    # Header + 15 accounts
    assert len(rows) == 16

    assert rows[0] == [
        "Account ID",
        "Account Number",
        "User ID",
        "Account Type",
        "Balance",
        "Status",
        "Created At",
    ]

    exported_account_numbers = {
        row[1]
        for row in rows[1:]
    }

    assert exported_account_numbers == expected_account_numbers