
from sqlalchemy import (
    Column,
    Integer,
    String,
    Numeric,
    DateTime,
    ForeignKey
)
from sqlalchemy.sql import func
from database import Base


# --------------------------------
# USER TABLE
# --------------------------------

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)

    name = Column(String(100), nullable=False)

    email = Column(
        String(150),
        unique=True,
        index=True,
        nullable=False
    )

    hashed_password = Column(String(255), nullable=False)

    # USER or ADMIN
    role = Column(
        String(20),
        nullable=False,
        default="USER",
        server_default="USER"
    )

    created_at = Column(DateTime, server_default=func.now())

    token_version = Column(
        Integer,
        nullable=False,
        default=0,
        server_default="0"
    )


# --------------------------------
# TRANSACTION TABLE
# --------------------------------

class Transaction(Base):
    __tablename__ = "transactions"

    id = Column(Integer, primary_key=True, index=True)

    title = Column(String(150), nullable=False)

    amount = Column(Numeric(10, 2), nullable=False)

    # income or expense
    type = Column(String(20), nullable=False)

    sender_name = Column(String(150), nullable=True)

    category = Column(String(100), nullable=True)

    source = Column(String(50), nullable=True)

    description = Column(String(500), nullable=True)

    source_type = Column(
        String(30),
        nullable=False,
        default="manual",
        server_default="manual"
    )

    verification_status = Column(
        String(30),
        nullable=False,
        default="unverified",
        server_default="unverified"
    )

    user_id = Column(
        Integer,
        ForeignKey("users.id"),
        nullable=False,
        index=True
    )

    created_at = Column(DateTime, server_default=func.now())

    transaction_date = Column(DateTime, server_default=func.now())


# --------------------------------
# PAYMENT TABLE
# --------------------------------

class Payment(Base):
    __tablename__ = "payments"

    id = Column(Integer, primary_key=True, index=True)

    user_id = Column(
        Integer,
        ForeignKey("users.id"),
        nullable=False
    )

    razorpay_order_id = Column(
        String(100),
        unique=True,
        nullable=False
    )

    razorpay_payment_id = Column(
        String(100),
        unique=True,
        nullable=True
    )

    # Amount stored in paise
    amount_paise = Column(Integer, nullable=False)

    currency = Column(String(10), default="INR")

    status = Column(String(30), default="created")

    created_at = Column(DateTime, server_default=func.now())
