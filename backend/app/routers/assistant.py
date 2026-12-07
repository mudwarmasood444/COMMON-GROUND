# COMMONGROUND — Copyright (c) 2026 Shaik Mudwar Masood. All rights reserved.
"""LOLA AI + Telugu voice assistant backend.

Security model
- Auth required (JWT). Every fact is queried for `current_user` only — the AI never sees other users' private data.
- The AI cannot run queries: this router runs a fixed set of read-only lookups and hands the *results* to the model.
- Actions returned to the client are restricted to the ALLOWED_HREFS navigation whitelist.
- Inputs are length-limited; requests are rate-limited per user.
"""
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import utcnow
from ..models import CivicComplaint, Enquiry, HelpRequest, Listing, Notification, Transaction, User
from ..security import current_user
from ..services.assistant.engine import respond
from ..services.assistant.knowledge import ALLOWED_HREFS, DEFAULT_LOCATION
from ..services.assistant.provider import build_system_prompt, get_provider, safe_complete
from ..services.assistant.ratelimit import limiter
from ..services.civic_logic import STATUS_LABELS
from ..services.geo import bounding_box, haversine_km

router = APIRouter(prefix="/assistant", tags=["assistant"])

NEARBY_RADIUS_KM = 15


class Turn(BaseModel):
    role: str = Field(pattern="^(user|assistant)$")
    content: str = Field(max_length=2000)


class ChatIn(BaseModel):
    message: str = Field(min_length=1, max_length=1000)
    history: list[Turn] = Field(default_factory=list, max_length=12)
    language_hint: str | None = Field(default=None, pattern="^(te|en)$")
    latitude: float | None = Field(default=None, ge=-90, le=90)
    longitude: float | None = Field(default=None, ge=-180, le=180)


class ActionOut(BaseModel):
    label: str
    href: str
    auto: bool = False


class CardOut(BaseModel):
    title: str
    subtitle: str = ""
    href: str = "/explore"


class ChatOut(BaseModel):
    reply: str
    language: str
    intent: str
    source: str  # "rules" | "llm"
    actions: list[ActionOut] = []
    cards: list[CardOut] = []
    suggestions: list[str] = []


def _ago(ts: datetime) -> str:
    days = (utcnow() - ts).days
    return "today" if days <= 0 else f"{days}d ago"


def gather_facts(db: Session, user: User, lat: float | None, lng: float | None) -> dict:
    """Read-only, user-scoped lookups. Nothing here is writable or user-supplied SQL."""
    helped = db.scalar(
        select(func.count(func.distinct(HelpRequest.author_id))).where(HelpRequest.helper_id == user.id, HelpRequest.status == "completed")
    ) or 0
    active = db.scalar(
        select(func.count()).select_from(HelpRequest).where(
            HelpRequest.author_id == user.id, HelpRequest.status.in_(("open", "accepted", "in_progress"))
        )
    ) or 0
    txs = db.scalars(select(Transaction).where(Transaction.user_id == user.id).order_by(Transaction.created_at.desc()).limit(5))

    # location precedence: request → saved profile → default (Nellore)
    if lat is not None and lng is not None:
        here, label, is_default = (lat, lng), "your location", False
    elif user.latitude is not None and user.longitude is not None:
        here, label, is_default = (user.latitude, user.longitude), user.area or "your area", False
    else:
        here, label, is_default = (DEFAULT_LOCATION["lat"], DEFAULT_LOCATION["lng"]), "Nellore", True

    nearby = []
    a_, b_, c_, d_ = bounding_box(here[0], here[1], NEARBY_RADIUS_KM)  # SQL pre-filter; exact distance below
    open_reqs = db.scalars(
        select(HelpRequest).where(
            HelpRequest.status == "open", HelpRequest.privacy == "public", HelpRequest.author_id != user.id,
            HelpRequest.latitude.between(a_, b_), HelpRequest.longitude.between(c_, d_),
        ).limit(200)
    )
    for r in open_reqs:
        d = haversine_km(here[0], here[1], r.latitude, r.longitude)
        if d <= NEARBY_RADIUS_KM:
            nearby.append({"id": r.id, "title": r.title, "category": r.category, "distance_km": round(d, 1)})
    nearby.sort(key=lambda x: x["distance_km"])

    complaints = db.scalars(select(CivicComplaint).where(CivicComplaint.reporter_id == user.id).order_by(CivicComplaint.created_at.desc()).limit(3))
    active_listings = db.scalar(select(func.count()).select_from(Listing).where(Listing.seller_id == user.id, Listing.status.in_(("active", "reserved")))) or 0
    new_enq = db.scalar(
        select(func.count()).select_from(Enquiry).join(Listing, Listing.id == Enquiry.listing_id).where(Listing.seller_id == user.id, Enquiry.status == "new")
    ) or 0
    unread = db.scalar(select(func.count()).select_from(Notification).where(Notification.user_id == user.id, Notification.read_at.is_(None))) or 0

    return {
        "complaints": [{"id": c.id, "reference": c.reference, "title": c.title, "status_label": STATUS_LABELS.get(c.status, c.status)} for c in complaints],
        "lolex": {"active": active_listings, "new_enquiries": new_enq},
        "unread_notifications": unread,
        "name": user.name,
        "credits": user.credits,
        "members_helped": helped,
        "trust": user.trust_score,
        "rating": round(user.rating, 1),
        "active_requests": active,
        "transactions": [{"label": t.label, "amount": t.amount, "when": _ago(t.created_at)} for t in txs],
        "nearby": nearby[:3],
        "location_label": label,
        "location_is_default": is_default,
    }


@router.get("/status")
def status(user: User = Depends(current_user)):
    p = get_provider()
    return {"ai_enabled": p.enabled, "provider": p.name, "mode": "llm" if p.enabled else "rules"}


@router.post("/chat", response_model=ChatOut)
def chat(body: ChatIn, user: User = Depends(current_user), db: Session = Depends(get_db)):
    if not limiter.allow(user.id):
        raise HTTPException(429, "You're sending messages too quickly. Please wait a moment.")

    facts = gather_facts(db, user, body.latitude, body.longitude)
    rep = respond(body.message, facts, body.language_hint)
    text, source = rep.text, "rules"

    provider = get_provider()
    # Navigation is deterministic and instant; everything else may be phrased (or answered) by the model.
    if provider.enabled and rep.intent != "navigate":
        history = [t.model_dump() for t in body.history[-10:]] + [{"role": "user", "content": body.message}]
        draft = "" if rep.intent == "unknown" else rep.text
        llm = safe_complete(provider, build_system_prompt(rep.language, facts, draft), history)
        if llm:
            text, source = llm, "llm"

    actions = [a for a in rep.actions if a["href"] in ALLOWED_HREFS]  # defence in depth
    return ChatOut(
        reply=text, language=rep.language, intent=rep.intent, source=source,
        actions=actions, cards=rep.cards, suggestions=rep.suggestions,
    )
