# 💳 PayTrack – Payment Management System

PayTrack is a full-stack web application designed to manage personal finances, track income and expenses, and handle online payments securely using the Razorpay Payment Gateway.

The application provides separate Admin and User dashboards with role-based access control, transaction management, payment tracking, financial analytics, and Excel report generation.

---

## 🚀 Features

### 1. Authentication & Authorization
- User Registration and Login
- Secure Password Hashing using bcrypt
- JWT-Based Authentication
- Role-Based Access Control (ADMIN and USER)
- Separate Admin and User Dashboards
- Backend Role Verification

### 2. User Dashboard
- View Personal Financial Dashboard
- Add Income and Expenses
- Edit and Delete Transactions
- View Total Balance
- Track Total Income and Expenses
- Search and Filter Transactions
- Monthly Income vs Expenses Chart
- Export Personal Transactions as CSV
- View Personal Payment History

### 3. Admin Dashboard
- View Overall System Statistics
- View Total Registered Users
- View All Users' Transactions
- View All Users' Payment Records
- Monitor Total Income and Expenses
- View Total Transactions and Payments
- View Successful Payment Amount
- Refresh Admin Dashboard Data
- Download Complete Excel Reports

### 4. Excel Report Export

Admin can download a complete Excel report containing four worksheets:

| Sheet | Description |
|---|---|
| Users | Registered user details and roles |
| Transactions | Transactions of all users |
| Payments | Razorpay payment records |
| Summary | Overall financial statistics |

The Excel report is generated using the SheetJS (xlsx) library.

### 5. Payment Management
- Razorpay Payment Gateway Integration
- Create Payment Orders
- Payment Signature Verification
- Payment History
- Payment Status Tracking
- Paid, Pending, Failed and Cancelled Status Handling

---

## 🛠️ Technology Stack

| Component | Technology |
|---|---|
| Frontend | React.js |
| Styling | CSS |
| Backend | Python |
| Backend Framework | FastAPI |
| Database | MySQL |
| ORM | SQLAlchemy |
| Authentication | JWT |
| Password Security | bcrypt |
| Payment Gateway | Razorpay |
| Charts | Recharts |
| Excel Export | SheetJS (xlsx) |
| API Testing | Swagger UI, Postman |
| Version Control | Git and GitHub |

---

## 📂 Project Structure

```text
PaymentManagementSystem/
│
├── backend/
│   ├── admin.py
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
│   │   │   └── axios.js
│   │   ├── App.jsx
│   │   ├── App.css
│   │   └── main.jsx
│   │
│   ├── package.json
│   ├── package-lock.json
│   └── index.html
│
├── README.md
└── .gitignore
```

---

## ⚙️ Installation and Setup

### 1. Clone the Repository

```bash
git clone https://github.com/vidhi-code-00/PayTrack-Payment-Management-System.git

cd PayTrack-Payment-Management-System
```

### 2. Backend Setup

Open PowerShell and run:

```powershell
cd backend

py -m venv venv

venv\Scripts\python.exe -m pip install -r requirements.txt
```

### 3. Configure Environment Variables

Create a `.env` file inside the backend folder using `.env.example`.

Configure the following variables:

```env
DATABASE_URL=your_mysql_database_url
SECRET_KEY=your_secret_key
RAZORPAY_KEY_ID=your_razorpay_key_id
RAZORPAY_KEY_SECRET=your_razorpay_key_secret
```

**Important:** Replace the placeholder values with your own credentials. Never upload your actual `.env` file or secret keys to GitHub.

### 4. Database Setup

Open MySQL Workbench and execute:

```sql
CREATE DATABASE IF NOT EXISTS payment_db;
```

Make sure your MySQL server is running and the database credentials are correctly configured.

### 5. Run the Backend Server

From the backend directory:

```powershell
venv\Scripts\python.exe -m uvicorn main:app --reload
```

Backend URL:

http://127.0.0.1:8000

Swagger API Documentation:

http://127.0.0.1:8000/docs

### 6. Frontend Setup

Open another terminal and run:

```powershell
cd frontend

npm install

npm run dev
```

Frontend URL:

http://localhost:5173

---

## 🔐 Role-Based Access Control

PayTrack provides two types of accounts.

### Admin Account

Admin has access to:
- Complete registered user information
- All users' transaction records
- All users' payment records
- Overall financial statistics
- Complete Excel report downloads

### User Account

Normal users can:
- Access their personal dashboard
- Add, edit and delete their own transactions
- View their own income and expenses
- View their own payment history
- Export their own transaction records

Admin access is validated on the backend to prevent unauthorized access to administrative information.

---

## 💰 Razorpay Payment Integration

PayTrack integrates the Razorpay Payment Gateway for online payment processing.

The payment workflow includes:

1. Create a payment order.
2. Process payment through Razorpay.
3. Verify payment signature on the backend.
4. Store payment details in MySQL.
5. Display payment status in the dashboard.

**Note:** The integration has been tested using Razorpay Test Mode. Test transactions do not transfer real money. Production use requires appropriate security testing, webhook configuration and payment verification.

---

## 📊 Dashboard and Financial Analytics

The application provides financial information through dashboard summary cards and charts.

- Total Balance
- Total Income
- Total Expenses
- Monthly Income vs Expenses
- Transaction History
- Payment History

Admin can monitor overall system-level information, while normal users can access only their own financial records.

---

## 🔮 Future Enhancements

- Advanced Financial Analytics
- Monthly Expense Reports
