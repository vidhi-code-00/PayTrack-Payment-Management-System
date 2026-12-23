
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


# User Table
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

    created_at = Column(
        DateTime,
        server_default=func.now()
    )


# Transaction Table
class Transaction(Base):
    __tablename__ = "transactions"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(150), nullable=False)
    amount = Column(Numeric(10, 2), nullable=False)
    type = Column(String(20), nullable=False)

    user_id = Column(
        Integer,
        ForeignKey("users.id"),
        nullable=False
    )

    created_at = Column(
        DateTime,
        server_default=func.now()
    )


# Payment Table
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
    amount_paise = Column(
        Integer,
        nullable=False
    )

    currency = Column(
        String(10),
        default="INR"
    )

    status = Column(
        String(30),
        default="created"
    )

    created_at = Column(
        DateTime,
        server_default=func.now()
    )
