# Bank of Python Portal

A banking management application built with **Python, FastAPI, PostgreSQL, and SQLAlchemy**. This project focuses on backend development, secure banking operations, and building a well-structured application. A React frontend is planned as the next stage.

## About the Project

Bank of Python Portal is a personal development project built to explore how banking applications work behind the scenes.

The application includes customer registration and authentication, account management, deposits, withdrawals, money transfers, transaction history, and administrative operations.

The backend follows a layered architecture, keeping API routes, business logic, and database operations separate. This makes the application easier to maintain, test, and extend.

## Tech Stack

**Backend**
- Python
- FastAPI
- SQLAlchemy
- PostgreSQL
- Alembic
- JWT Authentication
- Argon2 Password Hashing

**Testing**
- Pytest
- HTTPX

**Frontend (Planned)**
- React
- JavaScript
- Vite

## Key Features

### Authentication and User Management
- Customer registration and login
- JWT-based authentication
- Password hashing using Argon2
- Role-based access for customers and administrators
- User profile management
- Admin controls to activate and deactivate users

### Banking Operations
- Automatic savings account creation during customer registration
- Account details and balance management
- Deposits and withdrawals
- Money transfers between accounts
- Transaction history with filtering and pagination

### Admin Management
- Dashboard statistics
- User listing, searching, and pagination
- Account listing and filtering
- Account blocking and unblocking
- Transaction searching and detailed records
- CSV exports for account and transaction data

### Security and Data Integrity
- Protected API endpoints with role-based access control
- Account ownership and account status validation
- JWT validation and active-user checks
- Decimal-based monetary calculations
- Atomic database transactions for money transfers
- Rollback handling when a transfer fails
- Database-level protection against accidental deletion of account and transaction history
- CSV formula-injection protection
- Automated tests covering authentication, authorization, and banking operations

## Project Architecture

The backend uses a layered architecture to separate responsibilities and keep the code organized.

```text
React Frontend (Planned)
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

| Model | Responsibility |
|---|---|
| User | Customer details, login credentials, and roles |
| Account | Account numbers, account types, balances, and status |
| Transaction | Deposit, withdrawal, and transfer records |

Database schema changes are managed using **Alembic migrations**.

## API Documentation

Once the backend is running, you can explore and test the available API endpoints using:

- **Swagger UI:** [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs)
- **ReDoc:** [http://127.0.0.1:8000/redoc](http://127.0.0.1:8000/redoc)

### Main API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/v1/health` | API health check |
| GET | `/api/v1/health/database` | Database health check |
| POST | `/api/v1/auth/register` | Register a customer |
| POST | `/api/v1/auth/login` | User login |
| GET | `/api/v1/auth/me` | Get current user details |
| GET | `/api/v1/accounts/` | List customer accounts |
| GET | `/api/v1/accounts/{account_id}` | Get account details |
| POST | `/api/v1/accounts/{account_id}/deposit` | Deposit money |
| POST | `/api/v1/accounts/{account_id}/withdraw` | Withdraw money |
| GET | `/api/v1/accounts/{account_id}/transactions` | View transaction history |

Additional admin and money transfer endpoints are available in Swagger UI.

## Getting Started

### Prerequisites

- Python
- PostgreSQL
- Git

### 1. Clone the Repository

```powershell
git clone https://github.com/farhanmulla4188/bank-of-python-portal.git
cd bank-of-python-portal
```

### 2. Create a Virtual Environment

```powershell
cd backend
python -m venv .venv
```

### 3. Activate the Environment

For Windows PowerShell:

```powershell
.\.venv\Scripts\Activate.ps1
```

### 4. Install Dependencies

```powershell
python -m pip install --upgrade pip
pip install -r requirements.txt
```

### 5. Configure Environment Variables

Copy `.env.example` to `.env` and configure the required application settings and PostgreSQL database connection.

Make sure PostgreSQL is running and that separate databases are configured for development and testing.

**Important:** Never commit your actual `.env` file, database passwords, or secret keys to Git.

### 6. Apply Database Migrations

```powershell
python -m alembic upgrade head
```

### 7. Start the Backend

```powershell
python -m uvicorn app.main:app --reload
```

The backend will be available at:

[http://127.0.0.1:8000](http://127.0.0.1:8000)

## Running Tests

Run the test suite from the `backend` directory:

```powershell
python -m pytest -v
```

The automated tests cover authentication, authorization, account operations, money transfers, admin functionality, and data validation.

To check whether the SQLAlchemy models are consistent with the current database migrations, run:

```powershell
python -m alembic check
```

## Project Progress

- [x] FastAPI backend
- [x] PostgreSQL integration
- [x] SQLAlchemy models and repositories
- [x] Alembic database migrations
- [x] Customer registration and login
- [x] JWT authentication
- [x] Role-based access control
- [x] Account management
- [x] Deposits and withdrawals
- [x] Money transfers
- [x] Transaction history and filtering
- [x] Admin management
- [x] Pagination and CSV exports
- [x] Backend automated tests
- [ ] GitHub Actions CI
- [ ] React frontend
- [ ] Frontend-backend integration
- [ ] Deployment

## Security Notes

Security and data integrity are important parts of this project. Some of the measures implemented include:

- Passwords are hashed using Argon2 rather than stored as plain text.
- JWT authentication protects endpoints that require an authenticated user.
- Role-based access control restricts administrative operations.
- Account ownership checks prevent customers from accessing other users' accounts.
- Account status checks prevent operations on blocked accounts.
- Database transactions and rollback handling help maintain consistency during money transfers.
- Decimal-based calculations are used for monetary values.
- Database constraints help protect account and transaction history from accidental deletion.
- CSV exports include protection against formula injection.
- Sensitive configuration is stored in environment variables and excluded from Git.

## Disclaimer

This project is developed for educational and portfolio purposes. It is not a production banking system and must not be used to process real financial transactions or store real banking information.

## Author

**Farhan Mulla**

GitHub: [farhanmulla4188](https://github.com/farhanmulla4188)