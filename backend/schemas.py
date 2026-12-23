
from pydantic import BaseModel, EmailStr, Field
from decimal import Decimal
from datetime import datetime


class UserCreate(BaseModel):
    name: str
    email: EmailStr
    password: str = Field(min_length=8)


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserResponse(BaseModel):
    id: int
    name: str
    email: EmailStr

    class Config:
        from_attributes = True


class TransactionCreate(BaseModel):
    title: str = Field(min_length=1, max_length=150)
    amount: Decimal = Field(gt=0, max_digits=10, decimal_places=2)
    type: str


class TransactionResponse(BaseModel):
    id: int
    title: str
    amount: Decimal
    type: str
    user_id: int
    created_at: datetime

    class Config:
        from_attributes = True
