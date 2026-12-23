
import os
import hmac
import hashlib
import logging
import razorpay

from decimal import Decimal
from typing import Literal

from dotenv import load_dotenv
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from database import get_db
from models import Payment, User

# Centralized authentication
from auth import get_current_user


# --------------------------------
# ENVIRONMENT CONFIGURATION
# --------------------------------

load_dotenv(override=True)

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("payments")

KEY_ID = os.getenv("RAZORPAY_KEY_ID")
KEY_SECRET = os.getenv("RAZORPAY_KEY_SECRET")

if not KEY_ID or not KEY_SECRET:
    raise RuntimeError(
        "Razorpay test keys missing in .env file."
    )

client = razorpay.Client(
    auth=(KEY_ID, KEY_SECRET)
)


# --------------------------------
# ROUTER
# --------------------------------

router = APIRouter(
    prefix="/api/payments",
    tags=["Payments"]
)


# --------------------------------
# REQUEST SCHEMAS
# --------------------------------

class OrderRequest(BaseModel):
    amount: Decimal = Field(
        gt=0,
        max_digits=8,
        decimal_places=2
    )


class VerifyRequest(BaseModel):
    order_id: str
    payment_id: str
    signature: str


class OrderStatusRequest(BaseModel):
    order_id: str
    status: Literal["failed", "cancelled"]


# --------------------------------
# 1. CREATE RAZORPAY ORDER
# --------------------------------

@router.post("/create-order")
def create_order(
    data: OrderRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    amount_paise = int(
        data.amount * Decimal("100")
    )

    if amount_paise < 100:
        raise HTTPException(
            status_code=400,
            detail="Minimum payment amount is Rs. 1"
        )

    try:
        # Create order on Razorpay
        order = client.order.create({
            "amount": amount_paise,
            "currency": "INR",
            "receipt": (
                f"user_{current_user.id}_"
                f"{os.urandom(4).hex()}"
            )
        })

        # Save order in MySQL
        payment = Payment(
            user_id=current_user.id,
            razorpay_order_id=order["id"],
            razorpay_payment_id=None,
            amount_paise=amount_paise,
            currency="INR",
            status="created"
        )

        db.add(payment)
        db.commit()
        db.refresh(payment)

        logger.info(
            "Payment order created: %s",
            order["id"]
        )

        return {
            "order_id": order["id"],
            "amount": amount_paise,
            "currency": "INR",
            "key_id": KEY_ID
        }

    except Exception as e:
        db.rollback()

        logger.exception(
            "RAZORPAY CREATE ORDER FAILED: %s",
            str(e)
        )

        raise HTTPException(
            status_code=500,
            detail="Unable to create payment order."
        )


# --------------------------------
# 2. VERIFY SUCCESSFUL PAYMENT
# --------------------------------

@router.post("/verify")
def verify_payment(
    data: VerifyRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    try:
        payment = db.query(Payment).filter(
            Payment.razorpay_order_id == data.order_id,
            Payment.user_id == current_user.id
        ).first()

        if not payment:
            raise HTTPException(
                status_code=404,
                detail="Payment order not found."
            )

        if payment.status == "paid":
            raise HTTPException(
                status_code=400,
                detail="Payment already verified."
            )

        if payment.status != "created":
            raise HTTPException(
                status_code=400,
                detail="This payment order is no longer pending."
            )

        # Generate expected signature
        message = (
            f"{data.order_id}|{data.payment_id}"
        )

        expected_signature = hmac.new(
            KEY_SECRET.encode("utf-8"),
            message.encode("utf-8"),
            hashlib.sha256
        ).hexdigest()

        # Verify signature
        if not hmac.compare_digest(
            expected_signature,
            data.signature
        ):
            raise HTTPException(
                status_code=400,
                detail="Payment verification failed."
            )

        # Update payment record
        payment.razorpay_payment_id = data.payment_id
        payment.status = "paid"

        db.commit()
        db.refresh(payment)

        logger.info(
            "Payment successfully verified: %s",
            data.order_id
        )

        return {
            "message": "Payment verified successfully!",
            "status": "paid",
            "order_id": data.order_id,
            "payment_id": data.payment_id
        }

    except HTTPException:
        raise

    except Exception as e:
        db.rollback()

        logger.exception(
            "PAYMENT VERIFICATION FAILED: %s",
            str(e)
        )

        raise HTTPException(
            status_code=500,
            detail="Payment verification failed."
        )


# --------------------------------
# 3. UPDATE FAILED / CANCELLED STATUS
# --------------------------------

@router.post("/update-status")
def update_payment_status(
    data: OrderStatusRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    try:
        payment = db.query(Payment).filter(
            Payment.razorpay_order_id == data.order_id,
            Payment.user_id == current_user.id
        ).first()

        if not payment:
            raise HTTPException(
                status_code=404,
                detail="Payment order not found."
            )

        # Never overwrite successful payment
        if payment.status == "paid":
            return {
                "message": "Payment is already successful.",
                "status": "paid"
            }

        # Update only pending orders
        if payment.status == "created":

            payment.status = data.status

            db.commit()
            db.refresh(payment)

            logger.info(
                "Payment status updated: %s -> %s",
                data.order_id,
                data.status
            )

        return {
            "message": "Payment status updated successfully.",
            "status": payment.status,
            "order_id": payment.razorpay_order_id
        }

    except HTTPException:
        raise

    except Exception as e:
        db.rollback()

        logger.exception(
            "PAYMENT STATUS UPDATE FAILED: %s",
            str(e)
        )

        raise HTTPException(
            status_code=500,
            detail="Unable to update payment status."
        )


# --------------------------------
# 4. GET PAYMENT HISTORY
# --------------------------------

@router.get("/history")
def get_payment_history(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    try:
        payments = db.query(Payment).filter(
            Payment.user_id == current_user.id
        ).order_by(
            Payment.created_at.desc()
        ).all()

        return [
            {
                "id": payment.id,
                "order_id": payment.razorpay_order_id,
                "payment_id": payment.razorpay_payment_id,

                "amount": float(
                    Decimal(payment.amount_paise) /
                    Decimal("100")
                ),

                "currency": payment.currency,
                "status": payment.status,
                "created_at": payment.created_at
            }

            for payment in payments
        ]

    except Exception as e:
        logger.exception(
            "PAYMENT HISTORY ERROR: %s",
            str(e)
        )

        raise HTTPException(
            status_code=500,
            detail="Unable to fetch payment history."
        )
