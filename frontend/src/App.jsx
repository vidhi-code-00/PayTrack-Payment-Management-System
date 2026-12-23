
import React, { useEffect, useState } from "react";
import API from "./api/axios";
import "./App.css";
import * as XLSX from "xlsx";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";

function App() {
  // AUTHENTICATION
  const [token, setToken] = useState(
    localStorage.getItem("token")
  );

  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("user") || "null");
    } catch {
      return null;
    }
  });

  const [isLogin, setIsLogin] = useState(true);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loginRole, setLoginRole] = useState("USER");

  // TRANSACTIONS
  const [transactions, setTransactions] = useState([]);

  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [type, setType] = useState("expense");

  const [senderName, setSenderName] = useState("");
  const [category, setCategory] = useState("");
  const [source, setSource] = useState("");
  const [description, setDescription] = useState("");

  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState("all");
  const [editingId, setEditingId] = useState(null);

    // ADMIN DASHBOARD DATA
  const [adminSummary, setAdminSummary] = useState(null);
  const [adminUsers, setAdminUsers] = useState([]);
  const [adminTransactions, setAdminTransactions] = useState([]);
  const [adminPayments, setAdminPayments] = useState([]);
  const [adminLoading, setAdminLoading] = useState(false);
  const [adminError, setAdminError] = useState("");
  // EXPORT COMPLETE ADMIN DATA TO EXCEL
const exportAdminExcel = () => {
  const workbook = XLSX.utils.book_new();

  // USERS SHEET
  const usersSheet = XLSX.utils.json_to_sheet(adminUsers);
  XLSX.utils.book_append_sheet(workbook, usersSheet, "Users");

  // TRANSACTIONS SHEET
  const transactionsSheet =
    XLSX.utils.json_to_sheet(adminTransactions);

  XLSX.utils.book_append_sheet(
    workbook,
    transactionsSheet,
    "Transactions"
  );

  // PAYMENTS SHEET
  const paymentsSheet =
    XLSX.utils.json_to_sheet(adminPayments);

  XLSX.utils.book_append_sheet(
    workbook,
    paymentsSheet,
    "Payments"
  );

  // SUMMARY SHEET
  const summaryData = [
    {
      Particular: "Total Users",
      Value: adminSummary?.total_users ?? 0,
    },
    {
      Particular: "Total Transactions",
      Value: adminSummary?.total_transactions ?? 0,
    },
    {
      Particular: "Total Income",
      Value: adminSummary?.total_income ?? 0,
    },
    {
      Particular: "Total Expenses",
      Value: adminSummary?.total_expenses ?? 0,
    },
    {
      Particular: "Total Payments",
      Value: adminSummary?.total_payments ?? 0,
    },
    {
      Particular: "Total Paid Amount",
      Value: adminSummary?.total_paid_amount ?? 0,
    },
  ];

  const summarySheet =
    XLSX.utils.json_to_sheet(summaryData);

  XLSX.utils.book_append_sheet(
    workbook,
    summarySheet,
    "Summary"
  );

  XLSX.writeFile(
    workbook,
    "PayTrack_Admin_Report.xlsx"
  );
};

  // PAYMENT
  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentLoading, setPaymentLoading] = useState(false);

  const [paymentHistory, setPaymentHistory] = useState([]);
  const [paymentHistoryLoading, setPaymentHistoryLoading] = useState(false);
  const [paymentHistoryError, setPaymentHistoryError] = useState("");

  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const authConfig = {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  };
    // FETCH ALL ADMIN DATA
  const fetchAdminData = async () => {
    if (!token) return;

    setAdminLoading(true);
    setAdminError("");

    try {
      const [
        summaryRes,
        usersRes,
        transactionsRes,
        paymentsRes,
      ] = await Promise.all([
        API.get("/api/admin/summary", authConfig),
        API.get("/api/admin/users", authConfig),
        API.get("/api/admin/transactions", authConfig),
        API.get("/api/admin/payments", authConfig),
      ]);

      setAdminSummary(summaryRes.data);
      setAdminUsers(Array.isArray(usersRes.data) ? usersRes.data : []);
      setAdminTransactions(
        Array.isArray(transactionsRes.data) ? transactionsRes.data : []
      );
      setAdminPayments(
        Array.isArray(paymentsRes.data) ? paymentsRes.data : []
      );
    } catch (error) {
      console.error("Admin dashboard error:", error);
      setAdminError(
        error.response?.data?.detail ||
        "Unable to load admin dashboard."
      );
    } finally {
      setAdminLoading(false);
    }
  };

  // FETCH TRANSACTIONS
  const fetchTransactions = async () => {
    try {
      const response = await API.get(
        "/api/transactions/",
        authConfig
      );

      const data = response.data;

      setTransactions(
        Array.isArray(data)
          ? data
          : data.transactions || []
      );
    } catch (error) {
      console.error("Fetch transaction error:", error);
      setMessage("Unable to load transactions.");
    }
  };

  // FETCH PAYMENT HISTORY
  const fetchPaymentHistory = async () => {
    if (!token) return;

    setPaymentHistoryLoading(true);
    setPaymentHistoryError("");

    try {
      const response = await API.get(
        "/api/payments/history",
        authConfig
      );

      const data = response.data;

      setPaymentHistory(
        Array.isArray(data)
          ? data
          : data.payments || []
      );
    } catch (error) {
      console.error("Payment history error:", error);

      setPaymentHistoryError(
        error.response?.data?.detail ||
        "Unable to load payment history."
      );
    } finally {
      setPaymentHistoryLoading(false);
    }
  };

  // UPDATE PAYMENT STATUS
  const updateOrderStatus = async (orderId, status) => {
    try {
      await API.post(
        "/api/payments/update-status",
        {
          order_id: orderId,
          status: status,
        },
        authConfig
      );

      await fetchPaymentHistory();
      return true;
    } catch (error) {
      console.error("Payment status update error:", error);

      setMessage(
        error.response?.data?.detail ||
        "Unable to update payment status."
      );

      await fetchPaymentHistory();
      return false;
    }
  };

   // LOAD DASHBOARD BASED ON ROLE
  useEffect(() => {
    if (!token || !user) return;

    if (user.role === "ADMIN") {
      fetchAdminData();
    } else {
      fetchTransactions();
      fetchPaymentHistory();
    }
  }, [token, user?.role]);

  // LOGIN AND REGISTER
  const handleSubmit = async (e) => {
    e.preventDefault();

    setLoading(true);
    setMessage("");

    try {
      if (!isLogin) {
        await API.post("/api/auth/register", {
          name: name.trim(),
          email: email.trim(),
          password: password,
        });

        setMessage("Registration successful! Please login.");
        setIsLogin(true);
        setPassword("");
        return;
      }

      const response = await API.post(
        "/api/auth/login",
       {
  email: email.trim(),
  password: password,
  role: loginRole,
}
      );

      const receivedToken =
  response.data.access_token || response.data.token;

if (!receivedToken) {
  throw new Error("Login token not received.");
}

const loggedInUser = {
  ...(response.data.user || {}),
  id: response.data.user?.id ?? response.data.id,
  name:
    response.data.user?.name ||
    response.data.name ||
    name ||
    email.split("@")[0],
  email:
    response.data.user?.email ||
    response.data.email ||
    email,
  role:
    response.data.user?.role ||
    response.data.role ||
    loginRole,
};

localStorage.setItem("token", receivedToken);
localStorage.setItem("user", JSON.stringify(loggedInUser));

setToken(receivedToken);
setUser(loggedInUser);
setMessage("Login successful!");

    } catch (error) {
      console.error("Login/Register Error:", error);

      const detail = error.response?.data?.detail;

      let errorMessage = "Something went wrong. Please try again.";

      if (Array.isArray(detail)) {
        errorMessage = detail
          .map((item) => {
            const field = item.loc?.slice(1).join(".") || "Field";
            return `${field}: ${item.msg}`;
          })
          .join(", ");
      } else if (typeof detail === "string") {
        errorMessage = detail;
      } else if (typeof error.message === "string") {
        errorMessage = error.message;
      }
      setMessage(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  // RESET TRANSACTION FORM
  const resetTransactionForm = () => {
    setTitle("");
    setAmount("");
    setType("expense");
    setSenderName("");
    setCategory("");
    setSource("");
    setDescription("");
    setEditingId(null);
  };

  // ADD OR UPDATE TRANSACTION
  const addTransaction = async (e) => {
    e.preventDefault();

    if (
      !title.trim() ||
      !amount ||
      !Number.isFinite(Number(amount)) ||
      Number(amount) <= 0
    ) {
      setMessage("Please enter a valid title and amount.");
      return;
    }

    if (type === "income" && !senderName.trim()) {
      setMessage("Please enter the sender name for income.");
      return;
    }

    if (!category.trim()) {
      setMessage("Please enter a category.");
      return;
    }

    const transactionData = {
      title: title.trim(),
      amount: Number(amount),
      type: type,
      sender_name: type === "income" ? senderName.trim() : null,
      category: category.trim(),
      source: source.trim(),
      description: description.trim(),
    };

    try {
      if (editingId !== null) {
        await API.put(
          `/api/transactions/${editingId}`,
          transactionData,
          authConfig
        );

        setMessage("Transaction updated successfully!");
      } else {
        await API.post(
          "/api/transactions/",
          transactionData,
          authConfig
        );

        setMessage("Transaction added successfully!");
      }

      resetTransactionForm();
      await fetchTransactions();
    } catch (error) {
      console.error("Transaction save error:", error);

      const detail = error.response?.data?.detail;

      setMessage(
        typeof detail === "string"
          ? detail
          : "Unable to save transaction."
      );
    }
  };

  // EDIT TRANSACTION
  const editTransaction = (transaction) => {
    if (!transaction || transaction.id === undefined) {
      setMessage("Unable to select this transaction.");
      return;
    }

    setEditingId(transaction.id);
    setTitle(transaction.title || "");
    setAmount(String(transaction.amount ?? ""));
    setType(transaction.type || "expense");

    setSenderName(transaction.sender_name || "");
    setCategory(transaction.category || "");
    setSource(transaction.source || "");
    setDescription(transaction.description || "");

    setMessage(`Editing transaction: ${transaction.title}`);

    setTimeout(() => {
      document
        .getElementById("transaction-form")
        ?.scrollIntoView({
          behavior: "smooth",
          block: "center",
        });
    }, 100);
  };

  // CANCEL EDIT
  const cancelEdit = () => {
    resetTransactionForm();
    setMessage("Edit cancelled.");
  };

  // DELETE TRANSACTION
  const deleteTransaction = async (id) => {
    if (!window.confirm("Delete this transaction?")) {
      return;
    }

    try {
      await API.delete(
        `/api/transactions/${id}`,
        authConfig
      );

      setMessage("Transaction deleted successfully!");
      await fetchTransactions();
    } catch (error) {
      console.error("Delete error:", error);

      setMessage(
        error.response?.data?.detail ||
        "Unable to delete transaction."
      );
    }
  };

  // RAZORPAY PAYMENT
  const handleRazorpayPayment = async () => {
    if (
      !paymentAmount ||
      !Number.isFinite(Number(paymentAmount)) ||
      Number(paymentAmount) <= 0
    ) {
      setMessage("Please enter a valid payment amount.");
      return;
    }

    if (!window.Razorpay) {
      setMessage(
        "Razorpay Checkout not loaded. Please refresh the page."
      );
      return;
    }

    setPaymentLoading(true);
    setMessage("");

    try {
      const orderResponse = await API.post(
        "/api/payments/create-order",
        {
          amount: Number(paymentAmount),
        },
        authConfig
      );

      const order = orderResponse.data;

      await fetchPaymentHistory();

      let paymentVerificationStarted = false;
      let paymentAttemptFailed = false;

      const options = {
        key: order.key_id,
        amount: order.amount,
        currency: order.currency,
        name: "PayTrack",
        description: "Payment Management System",
        order_id: order.order_id,

        prefill: {
          name: user?.name || "",
          email: user?.email || "",
        },

        theme: {
          color: "#6c63ff",
        },

        handler: async function (response) {
          paymentVerificationStarted = true;

          try {
            await API.post(
              "/api/payments/verify",
              {
                order_id: response.razorpay_order_id,
                payment_id: response.razorpay_payment_id,
                signature: response.razorpay_signature,
              },
              authConfig
            );

            setMessage("Payment verified successfully!");
            setPaymentAmount("");
            await fetchPaymentHistory();
          } catch (error) {
            console.error("Verification error:", error);

            setMessage(
              error.response?.data?.detail ||
              "Payment verification failed."
            );

            await fetchPaymentHistory();
          } finally {
            setPaymentLoading(false);
          }
        },

        modal: {
          ondismiss: async function () {
            try {
              if (!paymentVerificationStarted) {
                const finalStatus = paymentAttemptFailed
                  ? "failed"
                  : "cancelled";

                await updateOrderStatus(
                  order.order_id,
                  finalStatus
                );

                setMessage(
                  finalStatus === "failed"
                    ? "Payment failed."
                    : "Payment cancelled."
                );
              }
            } finally {
              setPaymentLoading(false);
              fetchPaymentHistory();
            }
          },
        },
      };

      const razorpay = new window.Razorpay(options);

      razorpay.on("payment.failed", function (response) {
        console.error("Payment failed:", response.error);

        paymentAttemptFailed = true;

        setMessage(
          response.error?.description ||
          "Payment attempt failed. You can retry or close checkout."
        );
      });

      razorpay.open();
    } catch (error) {
      console.error("Payment error:", error);

      setMessage(
        error.response?.data?.detail ||
        "Unable to create payment order."
      );

      setPaymentLoading(false);
    }
  };

  // DATE FORMATTING
  const formatDate = (date) => {
    if (!date) return "Date unavailable";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "Date unavailable";
    }

    return parsedDate.toLocaleDateString("en-IN");
  };

  const formatDateTime = (date) => {
    if (!date) return "Date unavailable";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "Date unavailable";
    }

    return parsedDate.toLocaleString("en-IN");
  };

  // EXPORT CSV
  const exportTransactions = () => {
    if (transactions.length === 0) {
      setMessage("No transactions available to export.");
      return;
    }

    const headers = [
      "Transaction ID",
      "Title",
      "Type",
      "Amount (INR)",
      "Sender Name",
      "Category",
      "Source",
      "Description",
      "Date",
    ];

    const rows = transactions.map((transaction) => [
      transaction.id,
      transaction.title,
      transaction.type,
      Number(transaction.amount).toFixed(2),
      transaction.sender_name || "",
      transaction.category || "",
      transaction.source || "",
      transaction.description || "",
      formatDate(
        transaction.transaction_date || transaction.created_at
      ),
    ]);

    const csvContent = [headers, ...rows]
      .map((row) =>
        row
          .map((value) =>
            `"${String(value ?? "").replace(/"/g, '""')}"`
          )
          .join(",")
      )
      .join("\r\n");

    const blob = new Blob(
      ["\uFEFF" + csvContent],
      { type: "text/csv;charset=utf-8;" }
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "PayTrack_Transactions.csv";

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    URL.revokeObjectURL(url);

    setMessage("Transactions exported successfully!");
  };

  // LOGOUT
  const logout = async () => {
    let serverLogoutSuccessful = false;

    try {
      await API.post(
        "/api/auth/logout",
        {},
        authConfig
      );

      serverLogoutSuccessful = true;
    } catch (error) {
      console.error("Server logout error:", error);
    }

    localStorage.removeItem("token");
    localStorage.removeItem("user");

    setToken(null);
    setUser(null);

    setTransactions([]);
    setAdminSummary(null);
    setAdminUsers([]);
    setAdminTransactions([]);
    setAdminPayments([]);
    setAdminError("");
    setPaymentHistory([]);
    setPaymentHistoryError("");
    setPaymentAmount("");
    setPassword("");

    resetTransactionForm();

    setMessage(
      serverLogoutSuccessful
        ? "Logged out successfully. Please login again."
        : "Local logout completed, but server logout could not be confirmed."
    );
  };

  // FINANCIAL CALCULATIONS
  const income = transactions
    .filter((t) => t.type === "income")
    .reduce((sum, t) => sum + Number(t.amount), 0);

  const expenses = transactions
    .filter((t) => t.type === "expense")
    .reduce((sum, t) => sum + Number(t.amount), 0);

  const balance = income - expenses;

  // MONTHLY CHART
  const monthlyData = (() => {
    const result = [];

    for (let i = 5; i >= 0; i--) {
      const date = new Date();

      date.setDate(1);
      date.setMonth(date.getMonth() - i);

      const month = date.toLocaleString("en-IN", {
        month: "short",
      });

      const monthTransactions = transactions.filter((t) => {
        const transactionDate = new Date(
          t.transaction_date || t.created_at
        );

        return (
          !Number.isNaN(transactionDate.getTime()) &&
          transactionDate.getMonth() === date.getMonth() &&
          transactionDate.getFullYear() === date.getFullYear()
        );
      });

      result.push({
        month,

        Income: monthTransactions
          .filter((t) => t.type === "income")
          .reduce((sum, t) => sum + Number(t.amount), 0),

        Expenses: monthTransactions
          .filter((t) => t.type === "expense")
          .reduce((sum, t) => sum + Number(t.amount), 0),
      });
    }

    return result;
  })();

  // SEARCH AND FILTER
  const filteredTransactions = transactions.filter(
    (transaction) => {
      const searchText = search.toLowerCase().trim();

      const searchableText = [
        transaction.title,
        transaction.sender_name,
        transaction.category,
        transaction.source,
        transaction.description,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      const matchesSearch =
        searchableText.includes(searchText);

      const matchesType =
        filterType === "all" ||
        transaction.type === filterType;

      return matchesSearch && matchesType;
    }
  );

  // PAYMENT STATUS
  const getPaymentStatusLabel = (status) => {
    const normalizedStatus = String(status || "").toLowerCase();

    if (normalizedStatus === "created") {
      return "Pending";
    }

    return (
      normalizedStatus.charAt(0).toUpperCase() +
      normalizedStatus.slice(1)
    );
  };

  const getPaymentStatusStyle = (status) => {
    const normalizedStatus = String(status || "").toLowerCase();

    if (normalizedStatus === "paid") {
      return {
        backgroundColor: "#dcfce7",
        color: "#166534",
      };
    }

    if (normalizedStatus === "failed") {
      return {
        backgroundColor: "#fee2e2",
        color: "#991b1b",
      };
    }

    if (normalizedStatus === "cancelled") {
      return {
        backgroundColor: "#f3e8ff",
        color: "#6b21a8",
      };
    }

    return {
      backgroundColor: "#fef3c7",
      color: "#92400e",
    };
  };

  // LOGIN / REGISTER SCREEN
  if (!token) {
    return (
      <div className="auth-container">
        <div className="auth-card">
          <h1>PayTrack</h1>
          <p>Manage your money smartly</p>

          <h2>
            {isLogin ? "Welcome Back!" : "Create Account"}
          </h2>

          <form onSubmit={handleSubmit}>
            {isLogin && (
  <div className="form-group">
    <label htmlFor="loginRole">Login As</label>
    <select
      id="loginRole"
      value={loginRole}
      onChange={(e) => setLoginRole(e.target.value)}
      required
    >
      <option value="USER">User</option>
      <option value="ADMIN">Admin</option>
    </select>
  </div>
)}
            {!isLogin && (
              <input
                type="text"
                placeholder="Full Name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            )}

            <input
              type="email"
              placeholder="Email Address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />

            <input
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />

            <button type="submit" disabled={loading}>
              {loading
                ? "Please wait..."
                : isLogin
                ? "Login"
                : "Register"}
            </button>
          </form>

          <p>
            {isLogin
              ? "Don't have an account?"
              : "Already have an account?"}

            <button
              type="button"
              className="switch-btn"
             onClick={() => {
  setIsLogin(!isLogin);
  setLoginRole("USER");
  setMessage("");
}}
            >
              {isLogin ? "Register" : "Login"}
            </button>
          </p>

          {message && (
            <p className="message">{message}</p>
          )}
        </div>
      </div>
    );
  }
// ADMIN DASHBOARD
<button
  onClick={exportAdminExcel}
  disabled={adminLoading}
  className="export-btn"
>
  📥 Download Complete Excel Report
</button>
if (user?.role === "ADMIN") {
  return (
    <div className="dashboard-container">
      <header className="dashboard-header">
        <div>
          <h1>PayTrack Admin</h1>
          <p>Welcome, {user?.name || "Admin"}</p>
        </div>

        <button
          type="button"
          className="logout-btn"
          onClick={logout}
        >
          Logout
        </button>
      </header>

      {adminError && (
        <p className="message">{adminError}</p>
      )}

      <div className="admin-export-section">
  <button
    onClick={exportAdminExcel}
    disabled={adminLoading}
    className="export-btn"
  >
    📥 Download Complete Excel Report
  </button>
</div>

      <section className="transaction-list-card">
        <div className="list-header">
          <h2>Admin Overview</h2>
          <button
            className="export-btn"
            onClick={fetchAdminData}
            disabled={adminLoading}
          >
            {adminLoading ? "Loading..." : "↻ Refresh"}
          </button>
        </div>

        {adminLoading && !adminSummary ? (
          <p>Loading admin data...</p>
        ) : (
          <div className="summary-cards">
            <div className="summary-card">
              <h3>Total Users</h3>
              <h2>{adminSummary?.total_users ?? 0}</h2>
            </div>

            <div className="summary-card income-card">
              <h3>Total Income</h3>
              <h2>
                ₹{Number(adminSummary?.total_income ?? 0).toFixed(2)}
              </h2>
            </div>

            <div className="summary-card expense-card">
              <h3>Total Expenses</h3>
              <h2>
                ₹{Number(adminSummary?.total_expenses ?? 0).toFixed(2)}
              </h2>
            </div>

            <div className="summary-card">
              <h3>Total Transactions</h3>
              <h2>{adminSummary?.total_transactions ?? 0}</h2>
            </div>

            <div className="summary-card">
              <h3>Total Payments</h3>
              <h2>{adminSummary?.total_payments ?? 0}</h2>
            </div>

            <div className="summary-card balance-card">
              <h3>Successful Payment Amount</h3>
              <h2>
                ₹{Number(adminSummary?.total_paid_amount ?? 0).toFixed(2)}
              </h2>
            </div>
          </div>
        )}
      </section>

      <section className="transaction-list-card">
        <h2>All Registered Users</h2>

        {adminUsers.length === 0 ? (
          <p>No users found.</p>
        ) : (
          adminUsers.map((u) => (
            <div className="transaction-item" key={u.id}>
              <div className="transaction-details">
                <h3>{u.name}</h3>
                <p>Email: {u.email}</p>
                <p>User ID: {u.id}</p>
                <p>Role: {u.role}</p>
                <p>Joined: {formatDateTime(u.created_at)}</p>
              </div>
            </div>
          ))
        )}
      </section>

      <section className="transaction-list-card">
        <h2>All Users' Transactions</h2>

        {adminTransactions.length === 0 ? (
          <p>No transactions found.</p>
        ) : (
          adminTransactions.map((t) => (
            <div className="transaction-item" key={t.id}>
              <div className="transaction-details">
                <h3>{t.title}</h3>
                <h3>₹{Number(t.amount).toFixed(2)}</h3>
                <p>Type: {t.type}</p>
                <p>User: {t.user_name}</p>
                <p>Email: {t.user_email}</p>
                <p>Category: {t.category || "Not specified"}</p>
                <p>Source: {t.source || "Not specified"}</p>
                <p>Date: {formatDateTime(t.transaction_date || t.created_at)}</p>
              </div>
            </div>
          ))
        )}
      </section>

      <section className="transaction-list-card">
        <h2>All Users' Payments</h2>

        {adminPayments.length === 0 ? (
          <p>No payments found.</p>
        ) : (
          adminPayments.map((p) => (
            <div className="transaction-item" key={p.id}>
              <div className="transaction-details">
                <h3>
                  {p.currency || "INR"}{" "}
                  {Number(p.amount ?? 0).toFixed(2)}
                </h3>
                <p>User: {p.user_name}</p>
                <p>Email: {p.user_email}</p>
                <p>Order ID: {p.razorpay_order_id || "N/A"}</p>
                <p>Payment ID: {p.razorpay_payment_id || "N/A"}</p>
                <p>Date: {formatDateTime(p.created_at)}</p>
                <p>Status: {getPaymentStatusLabel(p.status)}</p>
              </div>

              <span
                style={{
                  ...getPaymentStatusStyle(p.status),
                  padding: "7px 13px",
                  borderRadius: "20px",
                  height: "fit-content",
                }}
              >
                {getPaymentStatusLabel(p.status)}
              </span>
            </div>
          ))
        )}
      </section>
    </div>
  );
}
  // DASHBOARD
  return (
    <div className="dashboard-container">
      <header className="dashboard-header">
        <div>
          <h1>PayTrack</h1>
          <p>
            Welcome, {user?.name || user?.email || "User"}
          </p>
        </div>

        <button
          type="button"
          className="logout-btn"
          onClick={logout}
        >
          Logout
        </button>
      </header>

      {/* SUMMARY CARDS */}
      <div className="summary-cards">
        <div className="summary-card balance-card">
          <h3>Total Balance</h3>
          <h2>₹{balance.toFixed(2)}</h2>
        </div>

        <div className="summary-card income-card">
          <h3>Total Income</h3>
          <h2>₹{income.toFixed(2)}</h2>
        </div>

        <div className="summary-card expense-card">
          <h3>Total Expenses</h3>
          <h2>₹{expenses.toFixed(2)}</h2>
        </div>
      </div>

      {/* MONTHLY CHART */}
      <section className="chart-card">
        <h2>Monthly Income vs Expenses</h2>

        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={monthlyData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="month" />
            <YAxis />
            <Tooltip />
            <Legend />

            <Bar dataKey="Income" fill="#22a06b" />
            <Bar dataKey="Expenses" fill="#e05252" />
          </BarChart>
        </ResponsiveContainer>
      </section>

      {/* RAZORPAY PAYMENT */}
      <section className="add-transaction-card">
        <h2>Make a Payment</h2>

        <input
          type="number"
          placeholder="Enter amount in INR"
          min="1"
          step="0.01"
          value={paymentAmount}
          onChange={(e) => setPaymentAmount(e.target.value)}
        />

        <button
          type="button"
          onClick={handleRazorpayPayment}
          disabled={paymentLoading}
        >
          {paymentLoading ? "Processing..." : "Pay Now"}
        </button>
      </section>

      {/* PAYMENT HISTORY */}
      <section className="transaction-list-card">
        <div className="list-header">
          <h2>Payment History</h2>

          <button
            type="button"
            className="export-btn"
            onClick={fetchPaymentHistory}
            disabled={paymentHistoryLoading}
          >
            {paymentHistoryLoading
              ? "Refreshing..."
              : "↻ Refresh"}
          </button>
        </div>

        {paymentHistoryError && (
          <p className="message">{paymentHistoryError}</p>
        )}

        {paymentHistoryLoading && paymentHistory.length === 0 ? (
          <p>Loading payment history...</p>
        ) : paymentHistory.length === 0 ? (
          <p>No payment records found.</p>
        ) : (
          paymentHistory.map((payment) => {
            const status = String(
              payment.status || "unknown"
            ).toLowerCase();

            return (
              <div
                className="transaction-item"
                key={payment.id}
              >
                <div className="transaction-details">
                  <h3>
                    {payment.currency || "INR"}{" "}
                    {Number(payment.amount).toFixed(2)}
                  </h3>

                  <p>
                    <strong>Order ID:</strong>{" "}
                    {payment.order_id || "Not available"}
                  </p>

                  <p>
                    <strong>Payment ID:</strong>{" "}
                    {payment.payment_id || "Not completed"}
                  </p>

                  <p className="transaction-date">
                    📅 {formatDateTime(payment.created_at)}
                  </p>
                </div>

                <span
                  style={{
                    ...getPaymentStatusStyle(status),
                    padding: "7px 13px",
                    borderRadius: "20px",
                    fontSize: "13px",
                    fontWeight: "600",
                    display: "inline-block",
                    height: "fit-content",
                  }}
                >
                  {getPaymentStatusLabel(status)}
                </span>
              </div>
            );
          })
        )}
      </section>

      {/* ADD / EDIT TRANSACTION FORM */}
      <section
        className="add-transaction-card"
        id="transaction-form"
      >
        <h2>
          {editingId !== null
            ? "Edit Transaction"
            : "Add New Transaction"}
        </h2>

        <form onSubmit={addTransaction}>
          <input
            type="text"
            placeholder="Transaction Title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />

          <input
            type="number"
            placeholder="Amount in INR"
            min="0.01"
            step="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            required
          />

          <select
            value={type}
            onChange={(e) => {
              setType(e.target.value);

              if (e.target.value === "expense") {
                setSenderName("");
              }
            }}
          >
            <option value="expense">Expense</option>
            <option value="income">Income</option>
          </select>

          {type === "income" && (
            <input
              type="text"
              placeholder="Sender Name (Who sent the money?)"
              value={senderName}
              onChange={(e) => setSenderName(e.target.value)}
              required
            />
          )}

          <input
            type="text"
            placeholder={
              type === "income"
                ? "Category (Salary, Gift, Freelance...)"
                : "Category (Food, Shopping, Bills...)"
            }
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            required
          />

          <input
            type="text"
            placeholder={
              type === "income"
                ? "Source (Job, Freelance, Family...)"
                : "Source (Personal, Online, Cash...)"
            }
            value={source}
            onChange={(e) => setSource(e.target.value)}
          />

          <textarea
            placeholder="Description (Optional)"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
          />

          <button type="submit">
            {editingId !== null
              ? "Update Transaction"
              : "Add Transaction"}
          </button>

          {editingId !== null && (
            <button
              type="button"
              onClick={cancelEdit}
              className="cancel-btn"
            >
              Cancel
            </button>
          )}
        </form>
      </section>

      {message && (
        <p className="message">{message}</p>
      )}

      {/* RECENT TRANSACTIONS */}
      <section className="transaction-list-card">
        <div className="list-header">
          <h2>Recent Transactions</h2>

          <button
            type="button"
            className="export-btn"
            onClick={exportTransactions}
            disabled={transactions.length === 0}
          >
            ↓ Export CSV
          </button>
        </div>

        {/* SEARCH AND FILTER */}
        <div className="search-filter">
          <input
            type="text"
            placeholder="Search by title, sender, category or source..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
          >
            <option value="all">All Transactions</option>
            <option value="income">Income Only</option>
            <option value="expense">Expense Only</option>
          </select>
        </div>

        {/* TRANSACTION LIST */}
        {filteredTransactions.length === 0 ? (
          <p>No transactions found.</p>
        ) : (
          filteredTransactions.map((transaction) => (
            <div
              className="transaction-item"
              key={transaction.id}
            >
              <div className="transaction-details">
                <h3>{transaction.title}</h3>

                <h3>
                  ₹{Number(transaction.amount).toFixed(2)}
                </h3>

                <p>
                  <strong>Type:</strong>{" "}
                  {transaction.type}
                </p>

                {transaction.sender_name && (
                  <p>
                    <strong>Sender:</strong>{" "}
                    {transaction.sender_name}
                  </p>
                )}

                <p>
                  <strong>Category:</strong>{" "}
                  {transaction.category || "Not specified"}
                </p>

                <p>
                  <strong>Source:</strong>{" "}
                  {transaction.source || "Not specified"}
                </p>

                {transaction.description && (
                  <p>
                    <strong>Description:</strong>{" "}
                    {transaction.description}
                  </p>
                )}

                <p className="transaction-date">
                  📅{" "}
                  {formatDate(
                    transaction.transaction_date ||
                    transaction.created_at
                  )}
                </p>
              </div>

              <div className="transaction-actions">
                <button
                  type="button"
                  className="edit-btn"
                  onClick={() => editTransaction(transaction)}
                >
                  Edit
                </button>

                <button
                  type="button"
                  className="delete-btn"
                  onClick={() =>
                    deleteTransaction(transaction.id)
                  }
                >
                  Delete
                </button>
              </div>
            </div>
          ))
        )}
      </section>
    </div>
  );
}

export default App;
