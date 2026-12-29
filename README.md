
# Bank of Python Portal

A Full-Stack Banking Management Application built using Python, FastAPI, PostgreSQL, and React.

## Overview

Bank of Python Portal is a banking management application designed to demonstrate real-world backend development concepts, REST API design, database management, authentication, and secure transaction processing.

The project follows a layered architecture to keep business logic, API routes, database operations, and validation separate.

## Tech Stack

### Backend
- Python
- FastAPI
- SQLAlchemy
- PostgreSQL
- Alembic
- JWT Authentication
- Argon2 Password Hashing

### Testing
- Pytest
- HTTPX

### Frontend
- React (Planned)
- JavaScript (Planned)

## Features

- User registration and login
- JWT-based authentication
- Secure password hashing
- Customer account management
- Automatic savings account creation during registration
- Account balance management
- Deposit functionality
- Withdrawal functionality
- Transaction history
- Transaction pagination and filtering
- PostgreSQL database integration
- Database migrations using Alembic
- Automated backend tests

## Project Architecture

```text
React Frontend
      |
      v
FastAPI REST API
      |
      v
API Routes
      |
      v
Authentication & Validation
      |
      v
Service Layer
      |
      v
Repository Layer
      |
      v
SQLAlchemy ORM
      |
      v
PostgreSQL Database
```

## Database Models

### User
Stores customer information, login credentials, and roles.

### Account
Stores account numbers, account types, balances, and account status.

### Transaction
Stores deposits, withdrawals, transaction amounts, and balance history.

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/v1/health` | API health check |
| GET | `/api/v1/health/database` | Database health check |
| POST | `/api/v1/auth/register` | Register customer |
| POST | `/api/v1/auth/login` | User login |
| GET | `/api/v1/auth/me` | Current user details |
| GET | `/api/v1/accounts/` | List accounts |
| GET | `/api/v1/accounts/{account_id}` | Account details |
| POST | `/api/v1/accounts/{account_id}/deposit` | Deposit money |
| POST | `/api/v1/accounts/{account_id}/withdraw` | Withdraw money |
| GET | `/api/v1/accounts/{account_id}/transactions` | Transaction history |

## Local Setup

### 1. Clone Repository

```bash
git clone https://github.com/farhanmulla4188/bank-of-python-portal.git
cd bank-of-python-portal
```

### 2. Create Virtual Environment

```bash
cd backend
python -m venv .venv
```

### 3. Activate Environment

Windows PowerShell:

```powershell
.\.venv\Scripts\Activate.ps1
```

### 4. Install Dependencies

```bash
python -m pip install --upgrade pip
pip install -r requirements.txt
```

### 5. Configure Environment Variables

Copy `.env.example` to `.env` and configure your local PostgreSQL database connection and required application settings.

Never commit your actual `.env` file or credentials.

### 6. Run Database Migrations

```bash
python -m alembic upgrade head
```

### 7. Start Backend Server

```bash
python -m uvicorn app.main:app --reload
```

Backend runs at:

`http://127.0.0.1:8000`

## Running Tests

From the backend directory:

```bash
python -m pytest tests/ -v
```

## Project Status

- [x] Backend API development
- [x] PostgreSQL integration
- [x] JWT authentication
- [x] Account management
- [x] Deposit and withdrawal
- [x] Transaction history
- [x] Backend automated tests
- [ ] Admin role authorization review
- [ ] React frontend
- [ ] Frontend-backend integration
- [ ] Cloud deployment

## Security Notes

- Passwords are stored as secure hashes.
- Authentication uses JWT tokens.
- Environment variables are used for sensitive configuration.
- Banking amounts use decimal-based precision.
- Database transactions help maintain data consistency.

## Disclaimer

This project is developed for educational and portfolio purposes. It is not intended to process real financial transactions or store real banking information.

## Author

**Farhan Mulla**

GitHub: [farhanmulla4188](https://github.com/farhanmulla4188)
