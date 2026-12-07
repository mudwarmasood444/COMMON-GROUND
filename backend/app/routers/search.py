# COMMONGROUND — Copyright (c) 2026 Shaik Mudwar Masood. All rights reserved.
"""Global search across what the signed-in user is allowed to see. Reuses each module's own visibility rules."""
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import CivicComplaint, HelpRequest, Listing, User
from ..security import current_user
from ..services.assistant.ratelimit import RateLimiter
from ..services.help_content import ARTICLES
from ..services.search_text import like_pattern

router = APIRouter(tags=["search"])
_limit = RateLimiter(limit=60, window_s=60)
PER_GROUP = 5

PAGES = [
    ("Dashboard", "/dashboard"), ("Explore requests", "/explore"), ("Create a request", "/create"), ("Matches", "/matches"),
    ("Wallet", "/wallet"), ("Impact", "/impact"), ("Ripple", "/ripple"), ("Profile", "/profile"),
    ("LOLEX marketplace", "/lolex"), ("Sell on LOLEX", "/lolex/sell"), ("Seller dashboard", "/lolex/seller"),
    ("Nellore Civic", "/civic"), ("Report a civic issue", "/civic/report"), ("My complaints", "/civic/my-complaints"),
    ("Civic issue map", "/civic/map"), ("Municipal contacts", "/civic/contacts"), ("Help Center", "/help"),
]


@router.get("/search")
def search(q: str = Query(min_length=2, max_length=100), user: User = Depends(current_user), db: Session = Depends(get_db)):
    if not _limit.allow(user.id):
        raise HTTPException(429, "Too many searches. Please wait a moment.")
    p = like_pattern(q)
    needle = q.strip().lower()

    # Help requests: open, not private; "verified" only for verified members (same rule as /requests/nearby).
    reqs = db.scalars(
        select(HelpRequest).where(HelpRequest.status == "open", HelpRequest.privacy != "private", HelpRequest.author_id != user.id,
                                  or_(HelpRequest.title.ilike(p, escape="\\"), HelpRequest.description.ilike(p, escape="\\")))
        .order_by(HelpRequest.created_at.desc()).limit(PER_GROUP * 3)
    )
    can_verified = user.verification_status == "id_verified"
    requests = [r for r in reqs if r.privacy == "public" or can_verified][:PER_GROUP]

    listings = list(db.scalars(
        select(Listing).where(Listing.status.in_(("active", "reserved")),
                              or_(Listing.title.ilike(p, escape="\\"), Listing.brand.ilike(p, escape="\\"), Listing.description.ilike(p, escape="\\")))
        .order_by(Listing.created_at.desc()).limit(PER_GROUP)
    ))
    complaints = list(db.scalars(
        select(CivicComplaint).where(CivicComplaint.status != "rejected",
                                     or_(CivicComplaint.title.ilike(p, escape="\\"), CivicComplaint.reference.ilike(p, escape="\\")))
        .order_by(CivicComplaint.created_at.desc()).limit(PER_GROUP)
    ))
    help_hits = [a for a in ARTICLES if needle in a["question"].lower() or needle in a["answer"].lower()][:PER_GROUP]
    pages = [(t, h) for t, h in PAGES if needle in t.lower()][:PER_GROUP]

    return {
        "query": q.strip(),
        "pages": [{"title": t, "href": h} for t, h in pages],
        "requests": [{"id": r.id, "title": r.title, "subtitle": r.category, "href": f"/tasks/{r.id}"} for r in requests],
        "listings": [{"id": l.id, "title": l.title, "subtitle": f"₹{l.price:,} · {l.category}", "href": f"/lolex/listings/{l.id}"} for l in listings],
        "complaints": [{"id": c.id, "title": c.title, "subtitle": f"{c.reference} · {c.status}", "href": f"/civic/complaints/{c.id}"} for c in complaints],
        "help": [{"id": a["id"], "title": a["question"], "subtitle": "", "href": f"/help#{a['id']}"} for a in help_hits],
    }
