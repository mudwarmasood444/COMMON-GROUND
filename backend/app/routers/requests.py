# COMMONGROUND — Copyright (c) 2026 Shaik Mudwar Masood. All rights reserved.
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import case, or_, select, update
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import HelpRequest, Message, Transaction, User
from ..schemas import MatchOut, MessageIn, MessageOut, RequestIn, RequestOut, SuggestIn, SuggestOut
from ..security import current_user
from ..services.audit import notify
from ..services.search_text import like_pattern
from ..services.geo import bounding_box, haversine_km
from ..services.matching import score_helper, suggest

router = APIRouter(tags=["requests"])


def _out(r: HelpRequest, distance: float | None = None) -> RequestOut:
    item = RequestOut.model_validate(r)
    item.author_name = r.author.name if r.author else None
    if distance is not None:
        item.distance_km = round(distance, 2)
    return item


def _can_view(r: HelpRequest, user: User) -> bool:
    """Privacy rules: author and chosen helper always; 'public' for everyone; 'verified' for ID-verified members; 'private' never."""
    if r.author_id == user.id or r.helper_id == user.id:
        return True
    if r.privacy == "public":
        return True
    if r.privacy == "verified":
        return user.verification_status == "id_verified"
    return False


@router.post("/requests", response_model=RequestOut, status_code=201)
def create_request(body: RequestIn, user: User = Depends(current_user), db: Session = Depends(get_db)):
    req = HelpRequest(author_id=user.id, **body.model_dump())
    db.add(req)
    db.commit()
    db.refresh(req)
    return _out(req)


@router.get("/requests/mine", response_model=list[RequestOut])
def my_requests(
    role: str = Query("all", pattern="^(all|author|helper)$"),
    user: User = Depends(current_user),
    db: Session = Depends(get_db),
):
    """Requests the current user posted and/or is helping with, newest first."""
    cond = {
        "author": HelpRequest.author_id == user.id,
        "helper": HelpRequest.helper_id == user.id,
        "all": or_(HelpRequest.author_id == user.id, HelpRequest.helper_id == user.id),
    }[role]
    stmt = select(HelpRequest).where(cond).order_by(HelpRequest.created_at.desc()).limit(100)
    return [_out(r) for r in db.scalars(stmt)]


@router.get("/requests/nearby", response_model=list[RequestOut])
def nearby(
    lat: float = Query(ge=-90, le=90),
    lng: float = Query(ge=-180, le=180),
    radius_km: float = Query(5, gt=0, le=100),
    category: str | None = None,
    q: str | None = Query(None, max_length=100),
    limit: int = Query(50, ge=1, le=100),
    offset: int = Query(0, ge=0),
    user: User = Depends(current_user),
    db: Session = Depends(get_db),
):
    """Open requests within radius_km, nearest first. Excludes the caller's own requests and anything they may not see."""
    # Indexed bounding-box pre-filter in SQL: only rows near the point are loaded; exact distance is checked below.
    min_lat, max_lat, min_lng, max_lng = bounding_box(lat, lng, radius_km)
    stmt = select(HelpRequest).where(
        HelpRequest.status == "open", HelpRequest.privacy != "private", HelpRequest.author_id != user.id,
        HelpRequest.latitude.between(min_lat, max_lat), HelpRequest.longitude.between(min_lng, max_lng),
    )
    if category:
        stmt = stmt.where(HelpRequest.category == category)
    if q:
        like = like_pattern(q)
        stmt = stmt.where(or_(HelpRequest.title.ilike(like, escape="\\"), HelpRequest.description.ilike(like, escape="\\")))
    found: list[tuple[float, HelpRequest]] = []
    for r in db.scalars(stmt):
        if not _can_view(r, user):
            continue
        d = haversine_km(lat, lng, r.latitude, r.longitude)
        if d <= radius_km:
            found.append((d, r))
    found.sort(key=lambda x: x[0])
    return [_out(r, d) for d, r in found[offset : offset + limit]]


@router.get("/requests/{request_id}", response_model=RequestOut)
def get_request(request_id: int, user: User = Depends(current_user), db: Session = Depends(get_db)):
    req = db.get(HelpRequest, request_id)
    # 404 (not 403) for hidden requests so their existence is not revealed.
    if not req or not _can_view(req, user):
        raise HTTPException(404, "Request not found")
    return _out(req)


@router.get("/requests/{request_id}/matches", response_model=list[MatchOut])
def matches(request_id: int, user: User = Depends(current_user), db: Session = Depends(get_db)):
    req = db.get(HelpRequest, request_id)
    if not req:
        raise HTTPException(404, "Request not found")
    if req.author_id != user.id:
        raise HTTPException(403, "Only the author can view matches")
    results: list[MatchOut] = []
    min_lat, max_lat, min_lng, max_lng = bounding_box(req.latitude, req.longitude, req.radius_km)
    candidates = select(User).where(
        User.id != user.id, User.is_active.is_(True),
        User.latitude.between(min_lat, max_lat), User.longitude.between(min_lng, max_lng),
    )
    for helper in db.scalars(candidates):
        scored = score_helper(req, helper)
        if not scored:
            continue
        pct, dist, reasons = scored
        slots = (helper.availability or {}).get("slots") or []
        results.append(MatchOut(
            id=helper.id, name=helper.name, rating=helper.rating, trust_score=helper.trust_score,
            match_percent=pct, distance_km=round(dist, 2), skills=helper.skills,
            availability=("Available " + ", ".join(slots)) if slots else "Flexible", reasons=reasons,
        ))
    return sorted(results, key=lambda m: m.match_percent, reverse=True)[:10]


@router.post("/requests/{request_id}/accept/{helper_id}", response_model=RequestOut)
def accept(request_id: int, helper_id: int, user: User = Depends(current_user), db: Session = Depends(get_db)):
    req = db.get(HelpRequest, request_id)
    if not req or req.author_id != user.id:
        raise HTTPException(404, "Request not found")
    if helper_id == user.id:
        raise HTTPException(400, "You cannot be your own helper")
    helper = db.get(User, helper_id)
    if not helper or not helper.is_active:
        raise HTTPException(404, "Helper not found")
    # Atomic open → accepted transition: if two accepts race, exactly one UPDATE matches the WHERE clause.
    res = db.execute(
        update(HelpRequest).where(HelpRequest.id == request_id, HelpRequest.status == "open")
        .values(helper_id=helper_id, status="accepted")
    )
    if res.rowcount != 1:
        db.rollback()
        raise HTTPException(409, "Request is no longer open")
    notify(db, helper_id, "request_accepted", "You were chosen to help", req.title, f"/tasks/{req.id}")
    db.commit()
    db.refresh(req)
    return _out(req)


@router.post("/requests/{request_id}/complete", response_model=RequestOut)
def complete(request_id: int, user: User = Depends(current_user), db: Session = Depends(get_db)):
    """Author confirms completion → credits move from author to helper (10 credits per estimated hour).

    Race-safe on every database: the status flip, the debit and the credit are conditional UPDATEs checked by rowcount,
    inside one transaction. Double-clicks, retries or two tabs cannot pay a helper twice or overdraw the author.
    """
    req = db.get(HelpRequest, request_id)
    if not req or req.author_id != user.id:
        raise HTTPException(404, "Request not found")
    if req.status not in ("accepted", "in_progress") or not req.helper_id:
        raise HTTPException(409, "Request is not in progress")
    helper_id, cost = req.helper_id, max(1, round(req.estimated_hours * 10))
    title, hours = req.title, req.estimated_hours

    flipped = db.execute(
        update(HelpRequest).where(HelpRequest.id == request_id, HelpRequest.status.in_(("accepted", "in_progress"))).values(status="completed")
    )
    if flipped.rowcount != 1:
        db.rollback()
        raise HTTPException(409, "Request is not in progress")
    debited = db.execute(update(User).where(User.id == user.id, User.credits >= cost).values(credits=User.credits - cost))
    if debited.rowcount != 1:
        db.rollback()
        raise HTTPException(402, "Not enough credits")
    db.execute(
        update(User).where(User.id == helper_id).values(
            credits=User.credits + cost, completed_tasks=User.completed_tasks + 1,
            hours_contributed=User.hours_contributed + hours,
            impact_score=case((User.impact_score + 2 > 100, 100), else_=User.impact_score + 2),
        )
    )
    db.add_all([
        Transaction(user_id=user.id, request_id=request_id, label=f"Help received: {title}", amount=-cost),
        Transaction(user_id=helper_id, request_id=request_id, label=f"Helped: {title}", amount=cost),
    ])
    notify(db, helper_id, "credits_earned", f"You earned {cost} credits", f"Task completed: {title}", "/wallet")
    db.commit()
    db.expire_all()
    return _out(db.get(HelpRequest, request_id))  # type: ignore[arg-type]


# ── Task room messages: only the request's author and its accepted helper may read or write ──

def _participant_request(request_id: int, user: User, db: Session) -> HelpRequest:
    req = db.get(HelpRequest, request_id)
    if not req or user.id not in (req.author_id, req.helper_id):
        raise HTTPException(404, "Request not found")
    return req


@router.get("/requests/{request_id}/messages", response_model=list[MessageOut])
def list_messages(request_id: int, user: User = Depends(current_user), db: Session = Depends(get_db)):
    _participant_request(request_id, user, db)
    rows = db.execute(
        select(Message, User.name).join(User, User.id == Message.sender_id)
        .where(Message.request_id == request_id).order_by(Message.created_at.asc(), Message.id.asc()).limit(500)
    ).all()
    return [MessageOut(id=m.id, sender_id=m.sender_id, sender_name=name, body=m.body, created_at=m.created_at) for m, name in rows]


@router.post("/requests/{request_id}/messages", response_model=MessageOut, status_code=201)
def post_message(request_id: int, body: MessageIn, user: User = Depends(current_user), db: Session = Depends(get_db)):
    req = _participant_request(request_id, user, db)
    if req.status == "completed":
        raise HTTPException(409, "This task is completed; messaging is closed")
    msg = Message(request_id=request_id, sender_id=user.id, body=body.body.strip())
    db.add(msg)
    other = req.helper_id if user.id == req.author_id else req.author_id
    if other:
        notify(db, other, "message", f"New message from {user.name}", body.body.strip()[:140], f"/tasks/{req.id}")
    db.commit()
    db.refresh(msg)
    return MessageOut(id=msg.id, sender_id=user.id, sender_name=user.name, body=msg.body, created_at=msg.created_at)


@router.post("/ai/suggest", response_model=SuggestOut)
def ai_suggest(body: SuggestIn, user: User = Depends(current_user)):
    category, skills = suggest(body.text)
    return SuggestOut(category=category, skills=skills)
