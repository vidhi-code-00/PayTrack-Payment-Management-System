
# PayTrack – Payment Management System

A full-stack web application for managing personal finances and handling online payments.

## Features

### Authentication
- User Registration and Login
- Password Hashing using bcrypt
- JWT Authentication

### Transaction Management
- Add Income and Expenses
- Edit and Delete Transactions
- Search and Filter Transactions
- Export Transactions as CSV

### Dashboard
- Total Balance
- Total Income
- Total Expenses
- Monthly Income vs Expenses Chart

### Payment Management
- Razorpay Payment Gateway Integration
- Create Payment Orders
- Payment Signature Verification
- Payment History
- Paid, Pending, Failed and Cancelled Status Handling

## Technology Stack

| Component | Technology |
|---|---|
| Frontend | React.js |
| Backend | Python, FastAPI |
| Database | MySQL |
| ORM | SQLAlchemy |
| Authentication | JWT, bcrypt |
| Payment Gateway | Razorpay |
| Charts | Recharts |
| API Testing | Swagger, Postman |

## Project Structure

```text
PaymentManagementSystem/
├── backend/
│   ├── auth.py
│   ├── database.py
│   ├── main.py
│   ├── models.py
│   ├── payments.py
│   ├── schemas.py
│   ├── transactions.py
│   ├── requirements.txt
│   └── .env.example
│
├── frontend/
│   ├── src/
│   │   ├── api/
│   │   ├── App.jsx
│   │   ├── App.css
│   │   └── main.jsx
│   ├── package.json
│   └── index.html
│
└── README.md
```

## Installation

### 1. Clone Repository

```bash
git clone https://github.com/vidhi-code-00/PayTrack-Payment-Management-System.git
cd PayTrack-Payment-Management-System
```

### 2. Setup Backend

```powershell
cd backend
py -m venv venv
venv\Scripts\python.exe -m pip install -r requirements.txt
```

### 3. Configure Environment

Create a `.env` file inside the backend folder using `.env.example`.

Add your own MySQL credentials, JWT secret and Razorpay Test Mode credentials.

Never upload your actual `.env` file.

### 4. Setup Database

Open MySQL Workbench and execute:

```sql
CREATE DATABASE IF NOT EXISTS payment_db;
```

### 5. Run Backend

From the backend folder:

```powershell
venv\Scripts\python.exe -m uvicorn main:app --reload
```

Backend: http://127.0.0.1:8000

Swagger Documentation: http://127.0.0.1:8000/docs

### 6. Run Frontend

Open another terminal:

```powershell
cd frontend
npm install
npm run dev
```

Frontend: http://localhost:5173

## Payment Integration

PayTrack uses Razorpay for payment processing.

The integration has been tested using Razorpay Test Mode.

Test transactions are simulated and do not transfer real money.

Production deployment requires additional payment verification, webhook configuration and security testing.

## Future Enhancements

- Advanced Financial Analytics
- Monthly Expense Reports
- Payment Notifications
- Razorpay Webhook Integration
- Cloud Deployment

## Author

Vidhi

GitHub: https://github.com/vidhi-code-00

## License

No license has been specified yet.
