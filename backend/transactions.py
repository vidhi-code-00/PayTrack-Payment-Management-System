
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from database import get_db
from models import User, Transaction
from schemas import TransactionCreate, TransactionResponse
from auth import get_current_user


router = APIRouter(
    prefix="/api/transactions",
    tags=["Transactions"]
)


# --------------------------------
# ADD TRANSACTION
# --------------------------------

@router.post(
    "/",
    response_model=TransactionResponse
)
def add_transaction(
    transaction: TransactionCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    transaction_type = transaction.type.strip().lower()

    if transaction_type not in ["income", "expense"]:
        raise HTTPException(
            status_code=400,
            detail="Type must be income or expense"
        )

    # Income must have a sender name
    if transaction_type == "income" and not (
        transaction.sender_name and transaction.sender_name.strip()
    ):
        raise HTTPException(
            status_code=400,
            detail="Please enter the income sender name."
        )

    new_transaction = Transaction(
        title=transaction.title.strip(),
        amount=transaction.amount,
        type=transaction_type,

        sender_name=(
            transaction.sender_name.strip()
            if transaction_type == "income"
            and transaction.sender_name
            else None
        ),

        category=(
            transaction.category.strip()
            if transaction.category
            else None
        ),

        source=(
            transaction.source.strip()
            if transaction.source
            else None
        ),

        description=(
            transaction.description.strip()
            if transaction.description
            else None
        ),

        # Assigned by backend, not by the user
        source_type="manual",
        verification_status="unverified",

        # Never accept user_id from request body
        user_id=current_user.id
    )

    try:
        db.add(new_transaction)
        db.commit()
        db.refresh(new_transaction)

        return new_transaction

    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Unable to save transaction."
        )


# --------------------------------
# VIEW TRANSACTIONS
# --------------------------------

@router.get(
    "/",
    response_model=list[TransactionResponse]
)
def get_transactions(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    return db.query(Transaction).filter(
        Transaction.user_id == current_user.id
    ).order_by(
        Transaction.transaction_date.desc()
    ).all()


# --------------------------------
# DELETE TRANSACTION
# --------------------------------

@router.delete("/{transaction_id}")
def delete_transaction(
    transaction_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    transaction = db.query(Transaction).filter(
        Transaction.id == transaction_id,
        Transaction.user_id == current_user.id
    ).first()

    if not transaction:
        raise HTTPException(
            status_code=404,
            detail="Transaction not found"
        )

    try:
        db.delete(transaction)
        db.commit()

        return {
            "message": "Transaction deleted successfully"
        }

    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Unable to delete transaction."
        )


# --------------------------------
# UPDATE TRANSACTION
# --------------------------------

@router.put(
    "/{transaction_id}",
    response_model=TransactionResponse
)
def update_transaction(
    transaction_id: int,
    updated_data: TransactionCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    transaction = db.query(Transaction).filter(
        Transaction.id == transaction_id,
        Transaction.user_id == current_user.id
    ).first()

    if not transaction:
        raise HTTPException(
            status_code=404,
            detail="Transaction not found"
        )

    transaction_type = updated_data.type.strip().lower()

    if transaction_type not in ["income", "expense"]:
        raise HTTPException(
            status_code=400,
            detail="Type must be income or expense"
        )

    if transaction_type == "income" and not (
        updated_data.sender_name
        and updated_data.sender_name.strip()
    ):
        raise HTTPException(
            status_code=400,
            detail="Please enter the income sender name."
        )

    transaction.title = updated_data.title.strip()
    transaction.amount = updated_data.amount
    transaction.type = transaction_type

    transaction.sender_name = (
        updated_data.sender_name.strip()
        if transaction_type == "income"
        and updated_data.sender_name
        else None
    )

    transaction.category = (
        updated_data.category.strip()
        if updated_data.category
        else None
    )

    transaction.source = (
        updated_data.source.strip()
        if updated_data.source
        else None
    )

    transaction.description = (
        updated_data.description.strip()
        if updated_data.description
        else None
    )

    try:
        db.commit()
        db.refresh(transaction)

        return transaction

    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Unable to update transaction."
        )
