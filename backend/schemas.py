
from pydantic import BaseModel, EmailStr, Field
from decimal import Decimal
from datetime import datetime
from typing import Optional, Literal


# --------------------------------
# USER SCHEMAS
# --------------------------------

class UserCreate(BaseModel):
    name: str
    email: EmailStr
    password: str = Field(min_length=8)


class UserLogin(BaseModel):
    email: EmailStr
    password: str
    role: Literal["ADMIN", "USER"] = "USER"


class UserResponse(BaseModel):
    id: int
    name: str
    email: EmailStr
    role: str

    class Config:
        from_attributes = True


# --------------------------------
# TRANSACTION CREATE SCHEMA
# --------------------------------

class TransactionCreate(BaseModel):
    title: str = Field(min_length=1, max_length=150)

    amount: Decimal = Field(
        gt=0,
        max_digits=10,
        decimal_places=2
    )

    type: str

    sender_name: Optional[str] = Field(
        default=None,
        max_length=150
    )

    category: Optional[str] = Field(
        default=None,
        max_length=100
    )

    source: Optional[str] = Field(
        default=None,
        max_length=50
    )

    description: Optional[str] = Field(
        default=None,
        max_length=500
    )


# --------------------------------
# TRANSACTION RESPONSE SCHEMA
# --------------------------------

class TransactionResponse(BaseModel):
    id: int
    title: str
    amount: Decimal
    type: str

    sender_name: Optional[str] = None
    category: Optional[str] = None
    source: Optional[str] = None
    description: Optional[str] = None

    source_type: str
    verification_status: str

    user_id: int
    created_at: datetime
    transaction_date: datetime

    class Config:
        from_attributes = True
