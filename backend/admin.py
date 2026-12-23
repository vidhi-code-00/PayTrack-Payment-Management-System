
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func, case

from database import get_db
from models import User, Transaction, Payment
from auth import require_admin

router = APIRouter(prefix="/api/admin", tags=["Admin"])


@router.get("/summary")
def admin_summary(
    db: Session = Depends(get_db),
    current_admin: User = Depends(require_admin)
):
    total_users = db.query(func.count(User.id)).scalar() or 0
    total_transactions = db.query(func.count(Transaction.id)).scalar() or 0

    total_income = db.query(
        func.coalesce(
            func.sum(case(
                (Transaction.type == "income", Transaction.amount),
                else_=0
            )), 0
        )
    ).scalar() or 0

    total_expenses = db.query(
        func.coalesce(
            func.sum(case(
                (Transaction.type == "expense", Transaction.amount),
                else_=0
            )), 0
        )
    ).scalar() or 0

    total_payments = db.query(func.count(Payment.id)).scalar() or 0

    total_paid_amount = db.query(
        func.coalesce(
            func.sum(case(
                (Payment.status == "paid", Payment.amount_paise),
                else_=0
            )), 0
        )
    ).scalar() or 0

    return {
        "total_users": total_users,
        "total_transactions": total_transactions,
        "total_income": total_income,
        "total_expenses": total_expenses,
        "total_payments": total_payments,
        "total_paid_amount": total_paid_amount / 100
    }


@router.get("/users")
def get_all_users(
    db: Session = Depends(get_db),
    current_admin: User = Depends(require_admin)
):
    users = db.query(User).order_by(User.id.desc()).all()

    return [
        {
            "id": u.id,
            "name": u.name,
            "email": u.email,
            "role": u.role,
            "created_at": u.created_at
        }
        for u in users
    ]


@router.get("/transactions")
def get_all_transactions(
    db: Session = Depends(get_db),
    current_admin: User = Depends(require_admin)
):
    records = (
        db.query(Transaction, User)
        .join(User, Transaction.user_id == User.id)
        .order_by(Transaction.id.desc())
        .all()
    )

    return [
        {
            "id": t.id,
            "title": t.title,
            "amount": t.amount,
            "type": t.type,
            "sender_name": t.sender_name,
            "category": t.category,
            "source": t.source,
            "description": t.description,
            "source_type": t.source_type,
            "verification_status": t.verification_status,
            "user_id": t.user_id,
            "user_name": u.name,
            "user_email": u.email,
            "created_at": t.created_at,
            "transaction_date": t.transaction_date
        }
        for t, u in records
    ]


@router.get("/payments")
def get_all_payments(
    db: Session = Depends(get_db),
    current_admin: User = Depends(require_admin)
):
    records = (
        db.query(Payment, User)
        .join(User, Payment.user_id == User.id)
        .order_by(Payment.id.desc())
        .all()
    )

    return [
        {
            "id": p.id,
            "user_id": p.user_id,
            "user_name": u.name,
            "user_email": u.email,
            "razorpay_order_id": p.razorpay_order_id,
            "razorpay_payment_id": p.razorpay_payment_id,
            "amount": p.amount_paise / 100,
            "currency": p.currency,
            "status": p.status,
            "created_at": p.created_at
        }
        for p, u in records
    ]
