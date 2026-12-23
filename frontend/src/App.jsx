
import React, { useEffect, useState } from "react";
import API from "./api/axios";
import "./App.css";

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
  const [token, setToken] = useState(
    localStorage.getItem("token")
  );

  const [user, setUser] = useState(
    JSON.parse(localStorage.getItem("user") || "null")
  );

  const [isLogin, setIsLogin] = useState(true);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [transactions, setTransactions] = useState([]);

  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [type, setType] = useState("expense");

  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState("all");
  const [editingId, setEditingId] = useState(null);

  // Payment states
  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentLoading, setPaymentLoading] = useState(false);

  // Payment History states
  const [paymentHistory, setPaymentHistory] = useState([]);
  const [paymentHistoryLoading, setPaymentHistoryLoading] =
    useState(false);
  const [paymentHistoryError, setPaymentHistoryError] =
    useState("");

  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const authConfig = {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  };

  // --------------------------------
  // FETCH TRANSACTIONS
  // --------------------------------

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

  // --------------------------------
  // FETCH PAYMENT HISTORY
  // --------------------------------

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

  // --------------------------------
  // UPDATE FAILED / CANCELLED STATUS
  // --------------------------------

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

  // --------------------------------
  // LOAD DASHBOARD DATA
  // --------------------------------

  useEffect(() => {
    if (token) {
      fetchTransactions();
      fetchPaymentHistory();
    }
  }, [token]);

  // --------------------------------
  // LOGIN AND REGISTER
  // --------------------------------

  const handleSubmit = async (e) => {
    e.preventDefault();

    setLoading(true);
    setMessage("");

    try {
      if (!isLogin) {
        await API.post("/api/auth/register", {
          name,
          email,
          password,
        });

        setMessage(
          "Registration successful! Please login."
        );

        setIsLogin(true);
        setPassword("");

        return;
      }

      const response = await API.post(
        "/api/auth/login",
        {
          email,
          password,
        }
      );

      const receivedToken =
        response.data.access_token || response.data.token;

      if (!receivedToken) {
        throw new Error("Login token not received.");
      }

      const loggedInUser = response.data.user || {
        name: name || email.split("@")[0],
        email,
      };

      localStorage.setItem("token", receivedToken);

      localStorage.setItem(
        "user",
        JSON.stringify(loggedInUser)
      );

      setToken(receivedToken);
      setUser(loggedInUser);
      setMessage("Login successful!");

    } catch (error) {
      console.error(error);

      setMessage(
        error.response?.data?.detail ||
        error.message ||
        "Something went wrong."
      );

    } finally {
      setLoading(false);
    }
  };

  // --------------------------------
  // ADD / UPDATE TRANSACTION
  // --------------------------------

  const addTransaction = async (e) => {
    e.preventDefault();

    if (
      !title.trim() ||
      !amount ||
      Number(amount) <= 0
    ) {
      setMessage(
        "Please enter a valid title and amount."
      );

      return;
    }

    const transactionData = {
      title: title.trim(),
      amount: Number(amount),
      type,
    };

    try {
      if (editingId) {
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

      setTitle("");
      setAmount("");
      setType("expense");
      setEditingId(null);

      fetchTransactions();

    } catch (error) {
      console.error(error);

      setMessage(
        error.response?.data?.detail ||
        "Unable to save transaction."
      );
    }
  };

  // --------------------------------
  // EDIT TRANSACTION
  // --------------------------------

  const editTransaction = (transaction) => {
    setEditingId(transaction.id);
    setTitle(transaction.title);
    setAmount(transaction.amount);
    setType(transaction.type);

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  // --------------------------------
  // CANCEL EDIT
  // --------------------------------

  const cancelEdit = () => {
    setEditingId(null);
    setTitle("");
    setAmount("");
    setType("expense");
  };

  // --------------------------------
  // DELETE TRANSACTION
  // --------------------------------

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

      fetchTransactions();

    } catch (error) {
      console.error(error);
      setMessage("Unable to delete transaction.");
    }
  };

  // --------------------------------
  // RAZORPAY PAYMENT
  // --------------------------------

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

        // Successful payment callback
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

            setMessage(
              "Payment verified successfully!"
            );

            setPaymentAmount("");

            await fetchPaymentHistory();

          } catch (error) {
            console.error(
              "Verification error:",
              error
            );

            setMessage(
              error.response?.data?.detail ||
              "Payment verification failed."
            );

            await fetchPaymentHistory();

          } finally {
            setPaymentLoading(false);
          }
        },

        // Checkout closed by user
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

      razorpay.on(
        "payment.failed",
        function (response) {
          console.error(
            "Payment failed:",
            response.error
          );

          paymentAttemptFailed = true;

          setMessage(
            response.error?.description ||
            "Payment attempt failed. You can retry or close checkout."
          );
        }
      );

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

  // --------------------------------
  // EXPORT CSV
  // --------------------------------

  const exportTransactions = () => {
    if (transactions.length === 0) {
      setMessage(
        "No transactions available to export."
      );

      return;
    }

    const headers = [
      "Transaction ID",
      "Title",
      "Type",
      "Amount (INR)",
      "Date",
    ];

    const rows = transactions.map((transaction) => [
      transaction.id,
      transaction.title,
      transaction.type,
      Number(transaction.amount).toFixed(2),
      formatDate(transaction.created_at),
    ]);

    const csvContent = [
      headers,
      ...rows,
    ]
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

    setMessage(
      "Transactions exported successfully!"
    );
  };

  // --------------------------------
  // SECURE LOGOUT
  // --------------------------------

  const logout = async () => {
    let serverLogoutSuccessful = false;

    try {
      // Invalidate token on backend
      await API.post(
        "/api/auth/logout",
        {},
        authConfig
      );

      serverLogoutSuccessful = true;

    } catch (error) {
      console.error(
        "Server logout error:",
        error
      );
    }

    // Always clear local session
    // even if the server is unavailable.
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    setToken(null);
    setUser(null);

    setTransactions([]);
    setPaymentHistory([]);

    setPaymentHistoryError("");
    setPaymentAmount("");
    setPassword("");

    setEditingId(null);
    setTitle("");
    setAmount("");

    setMessage(
      serverLogoutSuccessful
        ? "Logged out successfully. Please login again."
        : "Local logout completed, but server logout could not be confirmed. Please check your connection."
    );
  };

  // --------------------------------
  // FINANCIAL CALCULATIONS
  // --------------------------------

  const income = transactions
    .filter((t) => t.type === "income")
    .reduce(
      (sum, t) => sum + Number(t.amount),
      0
    );

  const expenses = transactions
    .filter((t) => t.type === "expense")
    .reduce(
      (sum, t) => sum + Number(t.amount),
      0
    );

  const balance = income - expenses;

  // --------------------------------
  // DATE FORMATTING
  // --------------------------------

  const formatDate = (date) => {
    if (!date) return "Date unavailable";

    return new Date(date).toLocaleDateString("en-IN");
  };

  const formatDateTime = (date) => {
    if (!date) return "Date unavailable";

    return new Date(date).toLocaleString("en-IN");
  };

  // --------------------------------
  // MONTHLY CHART DATA
  // --------------------------------

  const monthlyData = (() => {
    const result = [];

    for (let i = 5; i >= 0; i--) {
      const date = new Date();

      date.setDate(1);
      date.setMonth(date.getMonth() - i);

      const month = date.toLocaleString("en-IN", {
        month: "short",
      });

      const monthTransactions = transactions.filter(
        (t) => {
          const transactionDate = new Date(
            t.created_at
          );

          return (
            transactionDate.getMonth() ===
              date.getMonth() &&
            transactionDate.getFullYear() ===
              date.getFullYear()
          );
        }
      );

      result.push({
        month,

        Income: monthTransactions
          .filter((t) => t.type === "income")
          .reduce(
            (sum, t) => sum + Number(t.amount),
            0
          ),

        Expenses: monthTransactions
          .filter((t) => t.type === "expense")
          .reduce(
            (sum, t) => sum + Number(t.amount),
            0
          ),
      });
    }

    return result;
  })();

  // --------------------------------
  // SEARCH AND FILTER
  // --------------------------------

  const filteredTransactions = transactions.filter(
    (transaction) => {
      const matchesSearch = transaction.title
        .toLowerCase()
        .includes(search.toLowerCase());

      const matchesType =
        filterType === "all" ||
        transaction.type === filterType;

      return matchesSearch && matchesType;
    }
  );

  // --------------------------------
  // PAYMENT STATUS LABEL
  // --------------------------------

  const getPaymentStatusLabel = (status) => {
    const normalizedStatus = String(
      status || ""
    ).toLowerCase();

    if (normalizedStatus === "created") {
      return "Pending";
    }

    return (
      normalizedStatus.charAt(0).toUpperCase() +
      normalizedStatus.slice(1)
    );
  };

  // --------------------------------
  // PAYMENT STATUS STYLE
  // --------------------------------

  const getPaymentStatusStyle = (status) => {
    const normalizedStatus = String(
      status || ""
    ).toLowerCase();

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

  // --------------------------------
  // LOGIN / REGISTER SCREEN
  // --------------------------------

  if (!token) {
    return (
      <div className="auth-container">
        <div className="auth-card">

          <h1>PayTrack</h1>
          <p>Manage your money smartly</p>

          <h2>
            {isLogin
              ? "Welcome Back!"
              : "Create Account"}
          </h2>

          <form onSubmit={handleSubmit}>

            {!isLogin && (
              <input
                type="text"
                placeholder="Full Name"
                value={name}
                onChange={(e) =>
                  setName(e.target.value)
                }
                required
              />
            )}

            <input
              type="email"
              placeholder="Email Address"
              value={email}
              onChange={(e) =>
                setEmail(e.target.value)
              }
              required
            />

            <input
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) =>
                setPassword(e.target.value)
              }
              required
            />

            <button
              type="submit"
              disabled={loading}
            >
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
              className="switch-btn"
              onClick={() => {
                setIsLogin(!isLogin);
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

  // --------------------------------
  // DASHBOARD
  // --------------------------------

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

        <ResponsiveContainer
          width="100%"
          height={300}
        >
          <BarChart data={monthlyData}>

            <CartesianGrid strokeDasharray="3 3" />

            <XAxis dataKey="month" />
            <YAxis />

            <Tooltip />
            <Legend />

            <Bar
              dataKey="Income"
              fill="#22a06b"
            />

            <Bar
              dataKey="Expenses"
              fill="#e05252"
            />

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
          onChange={(e) =>
            setPaymentAmount(e.target.value)
          }
        />

        <button
          type="button"
          onClick={handleRazorpayPayment}
          disabled={paymentLoading}
        >
          {paymentLoading
            ? "Processing..."
            : "Pay Now"}
        </button>

      </section>

      {/* PAYMENT HISTORY */}

      <section className="transaction-list-card">

        <div className="list-header">

          <h2>Payment History</h2>

          <button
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
          <p className="message">
            {paymentHistoryError}
          </p>
        )}

        {paymentHistoryLoading &&
        paymentHistory.length === 0 ? (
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

      {/* ADD / EDIT TRANSACTION */}

      <section className="add-transaction-card">

        <h2>
          {editingId
            ? "Edit Transaction"
            : "Add New Transaction"}
        </h2>

        <form onSubmit={addTransaction}>

          <input
            type="text"
            placeholder="Transaction Title"
            value={title}
            onChange={(e) =>
              setTitle(e.target.value)
            }
            required
          />

          <input
            type="number"
            placeholder="Amount"
            min="0.01"
            step="0.01"
            value={amount}
            onChange={(e) =>
              setAmount(e.target.value)
            }
            required
          />

          <select
            value={type}
            onChange={(e) =>
              setType(e.target.value)
            }
          >
            <option value="income">Income</option>
            <option value="expense">Expense</option>
          </select>

          <button type="submit">
            {editingId
              ? "Update Transaction"
              : "Add Transaction"}
          </button>

          {editingId && (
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
            placeholder="Search transaction..."
            value={search}
            onChange={(e) =>
              setSearch(e.target.value)
            }
          />

          <select
            value={filterType}
            onChange={(e) =>
              setFilterType(e.target.value)
            }
          >
            <option value="all">
              All Transactions
            </option>

            <option value="income">
              Income Only
            </option>

            <option value="expense">
              Expense Only
            </option>
          </select>

        </div>

        {/* TRANSACTION LIST */}

        {filteredTransactions.length === 0 ? (
          <p>No matching transactions found.</p>

        ) : (

          filteredTransactions.map((transaction) => (

            <div
              className="transaction-item"
              key={transaction.id}
            >

              <div className="transaction-details">

                <h3>{transaction.title}</h3>

                <p className="transaction-type">
                  {transaction.type === "income"
                    ? "Income"
                    : "Expense"}
                </p>

                <p className="transaction-date">
                  📅 {formatDate(transaction.created_at)}
                </p>

              </div>

              <strong
                className={
                  transaction.type === "income"
                    ? "income-text"
                    : "expense-text"
                }
              >
                {transaction.type === "income"
                  ? "+"
                  : "-"}
                ₹{Number(transaction.amount).toFixed(2)}
              </strong>

              <div className="transaction-actions">

                <button
                  className="edit-btn"
                  onClick={() =>
                    editTransaction(transaction)
                  }
                >
                  Edit
                </button>

                <button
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
