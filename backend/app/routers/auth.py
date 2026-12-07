# COMMONGROUND — Copyright (c) 2026 Shaik Mudwar Masood. All rights reserved.
from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Transaction, User
from ..schemas import LoginIn, ProfileUpdate, RegisterIn, TokenOut, UserOut
from ..security import create_token, current_user, hash_password, verify_password
from ..services.assistant.ratelimit import RateLimiter

router = APIRouter(prefix="/auth", tags=["auth"])

# Brute-force throttle: 10 attempts per minute per client IP + email (in-process; use Redis for multi-worker deployments).
_login_limiter = RateLimiter(limit=10, window_s=60)


@router.post("/register", response_model=TokenOut, status_code=status.HTTP_201_CREATED)
def register(body: RegisterIn, db: Session = Depends(get_db)):
    if db.scalar(select(User).where(User.email == body.email.lower())):
        raise HTTPException(status.HTTP_409_CONFLICT, "Email already registered")
    user = User(
        name=body.name,
        email=body.email.lower(),
        password_hash=hash_password(body.password),
        bio=body.bio,
        skills=body.skills,
        interests=body.interests,
        languages=body.languages,
        area=body.area,
        latitude=body.latitude,
        longitude=body.longitude,
        service_radius=body.service_radius,
        availability=body.availability.model_dump(),
    )
    db.add(user)
    db.flush()
    db.add(Transaction(user_id=user.id, label="Welcome bonus", amount=20))
    db.commit()
    return TokenOut(access_token=create_token(user.id))


@router.post("/login", response_model=TokenOut)
def login(body: LoginIn, request: Request, db: Session = Depends(get_db)):
    key = f"{request.client.host if request.client else 'unknown'}|{body.email.lower()}"
    if not _login_limiter.allow(key):
        raise HTTPException(status.HTTP_429_TOO_MANY_REQUESTS, "Too many sign-in attempts. Please wait a minute and try again.")
    user = db.scalar(select(User).where(User.email == body.email.lower()))
    if not user or not verify_password(body.password, user.password_hash):
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Incorrect email or password")
    return TokenOut(access_token=create_token(user.id))


@router.get("/me", response_model=UserOut)
def me(user: User = Depends(current_user)):
    return user


@router.put("/me", response_model=UserOut)
def update_me(body: ProfileUpdate, user: User = Depends(current_user), db: Session = Depends(get_db)):
    """Update the authenticated user's own profile. Only whitelisted fields can change (never credits, trust, role, email)."""
    changes = body.model_dump(exclude_unset=True)
    for key, value in changes.items():
        if key in ("name", "bio", "area") and value is None:
            continue
        setattr(user, key, value)
    db.commit()
    db.refresh(user)
    return user
