# COMMONGROUND — Copyright (c) 2026 Shaik Mudwar Masood. All rights reserved.
from fastapi import APIRouter, Depends
from sqlalchemy import case, func, select
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Transaction, User
from ..schemas import TransactionOut
from ..security import current_user

router = APIRouter(prefix="/wallet", tags=["wallet"])


@router.get("")
def balance(user: User = Depends(current_user), db: Session = Depends(get_db)):
    earned, spent = db.execute(
        select(
            func.coalesce(func.sum(case((Transaction.amount > 0, Transaction.amount), else_=0)), 0),
            func.coalesce(func.sum(case((Transaction.amount < 0, Transaction.amount), else_=0)), 0),
        ).where(Transaction.user_id == user.id)
    ).one()
    return {"balance": user.credits, "earned": int(earned), "spent": -int(spent)}


@router.get("/transactions", response_model=list[TransactionOut])
def transactions(user: User = Depends(current_user), db: Session = Depends(get_db)):
    stmt = select(Transaction).where(Transaction.user_id == user.id).order_by(Transaction.created_at.desc()).limit(100)
    return list(db.scalars(stmt))
