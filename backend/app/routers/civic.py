# COMMONGROUND — Copyright (c) 2026 Shaik Mudwar Masood. All rights reserved.
"""Nellore Civic API.

Truthfulness rules (enforced in code):
- A complaint's status can only be changed by staff (see routers/admin.py). Reporters can never set or edit it.
- Nothing is ever marked "forwarded" automatically; there is no municipal integration in this version.
- The contact directory starts empty; entries carry the official source they were verified from.

Privacy rules:
- Public views never contain the reporter's name or email, the exact address, the landmark, or exact coordinates
  (coordinates are rounded to ~110 m). The reporter and staff see the full record.
"""
import uuid
from datetime import datetime

from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile
from pydantic import BaseModel, Field, model_validator
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session, selectinload

from ..database import get_db
from ..models import CivicComplaint, CivicContact, ComplaintImage, ComplaintStatusHistory, ComplaintSupport, User
from ..security import current_user
from ..services.assistant.ratelimit import RateLimiter
from ..services.civic_logic import (
    CATEGORIES, EDITABLE_STATUSES, STATUS_LABELS, STATUSES, is_probable_duplicate, reference_number,
)
from ..services.geo import bounding_box, haversine_km, round_coord
from ..services.search_text import like_pattern
from ..services.uploads import save_image

router = APIRouter(prefix="/civic", tags=["civic"])

NELLORE = (14.4426, 79.9865)
SERVICE_RADIUS_KM = 60
MAX_IMAGES = 4

_create_limit = RateLimiter(limit=10, window_s=24 * 3600)
_support_limit = RateLimiter(limit=60, window_s=3600)
_upload_limit = RateLimiter(limit=40, window_s=3600)


# ───────────── schemas ─────────────

class ComplaintIn(BaseModel):
    category: str
    title: str = Field(min_length=5, max_length=160)
    description: str = Field(min_length=10, max_length=3000)
    address_text: str = Field("", max_length=300)
    landmark: str = Field("", max_length=200)
    ward: str = Field("", max_length=80)
    latitude: float | None = Field(None, ge=-90, le=90)
    longitude: float | None = Field(None, ge=-180, le=180)
    gps_used: bool = False

    @model_validator(mode="after")
    def _check(self):
        if self.category not in CATEGORIES:
            raise ValueError("unknown category")
        if (self.latitude is None) != (self.longitude is None):
            raise ValueError("latitude and longitude must be provided together")
        if self.latitude is not None and haversine_km(*NELLORE, self.latitude, self.longitude) > SERVICE_RADIUS_KM:  # type: ignore[arg-type]
            raise ValueError(f"location is outside the Nellore service area ({SERVICE_RADIUS_KM} km)")
        if self.latitude is None and len(self.address_text.strip()) < 5:
            raise ValueError("enter the address or a landmark, or share your GPS location")
        for f in ("title", "description", "address_text", "landmark", "ward"):
            setattr(self, f, getattr(self, f).strip())
        return self


class ImageOut(BaseModel):
    id: int
    url: str


class HistoryOut(BaseModel):
    status: str
    status_label: str
    note: str
    by_staff: bool
    created_at: datetime


class ComplaintOut(BaseModel):
    id: int
    reference: str
    category: str
    category_label: str
    title: str
    description: str
    ward: str
    status: str
    status_label: str
    created_at: datetime
    updated_at: datetime
    latitude: float | None
    longitude: float | None
    support_count: int
    supported_by_me: bool
    is_mine: bool
    images: list[ImageOut]
    history: list[HistoryOut]
    # private fields (reporter and staff only; empty for everyone else)
    address_text: str = ""
    landmark: str = ""
    gps_used: bool | None = None


class ComplaintBrief(BaseModel):
    id: int
    reference: str
    category: str
    category_label: str
    title: str
    ward: str
    status: str
    status_label: str
    created_at: datetime
    latitude: float | None
    longitude: float | None
    support_count: int
    is_mine: bool
    thumbnail: str | None = None


class ContactOut(BaseModel):
    id: int
    department: str
    role_title: str
    phone: str
    email: str
    address: str
    source_url: str
    verified_at: datetime | None


# ───────────── helpers ─────────────

def _is_staff(u: User) -> bool:
    return u.role in ("moderator", "admin")


def _support_counts(db: Session, ids: list[int]) -> dict[int, int]:
    if not ids:
        return {}
    return dict(db.execute(
        select(ComplaintSupport.complaint_id, func.count()).where(ComplaintSupport.complaint_id.in_(ids)).group_by(ComplaintSupport.complaint_id)
    ).all())


def _mine_supported(db: Session, user: User, ids: list[int]) -> set[int]:
    if not ids:
        return set()
    return set(db.scalars(select(ComplaintSupport.complaint_id).where(ComplaintSupport.user_id == user.id, ComplaintSupport.complaint_id.in_(ids))))


def brief(c: CivicComplaint, user: User, support: dict[int, int]) -> ComplaintBrief:
    private = c.reporter_id == user.id or _is_staff(user)
    return ComplaintBrief(
        id=c.id, reference=c.reference, category=c.category, category_label=CATEGORIES.get(c.category, c.category), title=c.title,
        ward=c.ward, status=c.status, status_label=STATUS_LABELS.get(c.status, c.status), created_at=c.created_at,
        latitude=c.latitude if private else round_coord(c.latitude), longitude=c.longitude if private else round_coord(c.longitude),
        support_count=support.get(c.id, 0), is_mine=c.reporter_id == user.id,
        thumbnail=f"/uploads/{c.images[0].path}" if c.images else None,
    )


def full(c: CivicComplaint, user: User, db: Session) -> ComplaintOut:
    private = c.reporter_id == user.id or _is_staff(user)
    sc = _support_counts(db, [c.id])
    return ComplaintOut(
        id=c.id, reference=c.reference, category=c.category, category_label=CATEGORIES.get(c.category, c.category), title=c.title,
        description=c.description, ward=c.ward, status=c.status, status_label=STATUS_LABELS.get(c.status, c.status),
        created_at=c.created_at, updated_at=c.updated_at,
        latitude=c.latitude if private else round_coord(c.latitude), longitude=c.longitude if private else round_coord(c.longitude),
        support_count=sc.get(c.id, 0), supported_by_me=c.id in _mine_supported(db, user, [c.id]), is_mine=c.reporter_id == user.id,
        images=[ImageOut(id=i.id, url=f"/uploads/{i.path}") for i in c.images],
        history=[HistoryOut(status=h.status, status_label=STATUS_LABELS.get(h.status, h.status), note=h.note, by_staff=h.by_staff, created_at=h.created_at) for h in c.history],
        address_text=c.address_text if private else "", landmark=c.landmark if private else "", gps_used=c.gps_used if private else None,
    )


def _load(db: Session, complaint_id: int) -> CivicComplaint | None:
    return db.scalar(select(CivicComplaint).where(CivicComplaint.id == complaint_id).options(selectinload(CivicComplaint.images), selectinload(CivicComplaint.history)))


def _public_visible(c: CivicComplaint | None, user: User) -> bool:
    if not c:
        return False
    return c.status != "rejected" or c.reporter_id == user.id or _is_staff(user)


# ───────────── reference data ─────────────

@router.get("/meta")
def meta():
    return {
        "categories": [{"id": k, "label": v} for k, v in CATEGORIES.items()],
        "statuses": [{"id": s, "label": STATUS_LABELS[s]} for s in STATUSES],
        "service_area": {"lat": NELLORE[0], "lng": NELLORE[1], "radius_km": SERVICE_RADIUS_KM, "name": "Nellore"},
        "limits": {"max_photos": MAX_IMAGES},
        "notice": "CommonGround is not connected to municipal systems. A complaint is marked “Forwarded” only when a staff member records that they forwarded it.",
    }


@router.get("/summary")
def summary(user: User = Depends(current_user), db: Session = Depends(get_db)):
    """Aggregate counts only (no personal data)."""
    by_status = dict(db.execute(select(CivicComplaint.status, func.count()).group_by(CivicComplaint.status)).all())
    by_cat = dict(db.execute(select(CivicComplaint.category, func.count()).where(CivicComplaint.status != "rejected").group_by(CivicComplaint.category)).all())
    mine = db.scalar(select(func.count()).select_from(CivicComplaint).where(CivicComplaint.reporter_id == user.id)) or 0
    return {"total": sum(by_status.values()), "by_status": by_status, "by_category": by_cat, "mine": mine}


@router.get("/contacts", response_model=list[ContactOut])
def contacts(user: User = Depends(current_user), db: Session = Depends(get_db)):
    rows = db.scalars(select(CivicContact).where(CivicContact.is_active.is_(True)).order_by(CivicContact.department))
    return [ContactOut(id=c.id, department=c.department, role_title=c.role_title, phone=c.phone, email=c.email, address=c.address,
                       source_url=c.source_url, verified_at=c.verified_at) for c in rows]


# ───────────── submit ─────────────

@router.get("/duplicates", response_model=list[ComplaintBrief])
def duplicates(
    category: str, title: str = Query("", max_length=160), ward: str = Query("", max_length=80),
    lat: float | None = Query(None, ge=-90, le=90), lng: float | None = Query(None, ge=-180, le=180),
    user: User = Depends(current_user), db: Session = Depends(get_db),
):
    """Existing open complaints that look like the one being drafted. Suggestions only; nothing is blocked."""
    if category not in CATEGORIES:
        raise HTTPException(422, "Unknown category")
    stmt = select(CivicComplaint).where(CivicComplaint.category == category, CivicComplaint.status.in_(("submitted", "under_review", "in_progress", "forwarded")))
    if lat is not None and lng is not None:
        a, b, c_, d = bounding_box(lat, lng, 0.3)
        stmt = stmt.where(CivicComplaint.latitude.between(a, b), CivicComplaint.longitude.between(c_, d))
    elif ward:
        stmt = stmt.where(func.lower(CivicComplaint.ward) == ward.strip().lower())
    else:
        return []
    cands = list(db.scalars(stmt.order_by(CivicComplaint.created_at.desc()).limit(50).options(selectinload(CivicComplaint.images))))
    hits = [c for c in cands if is_probable_duplicate(
        new_title=title, new_lat=lat, new_lng=lng, new_ward=ward,
        old_title=c.title, old_lat=c.latitude, old_lng=c.longitude, old_ward=c.ward)][:5]
    sc = _support_counts(db, [c.id for c in hits])
    return [brief(c, user, sc) for c in hits]


@router.post("/complaints", response_model=ComplaintOut, status_code=201)
def submit(body: ComplaintIn, user: User = Depends(current_user), db: Session = Depends(get_db)):
    if not _create_limit.allow(user.id):
        raise HTTPException(429, "You have reached today's limit for new complaints. Please try again tomorrow.")
    c = CivicComplaint(reporter_id=user.id, reference=f"PENDING-{uuid.uuid4().hex[:16]}", **body.model_dump())
    db.add(c)
    db.flush()
    c.reference = reference_number(c.id, c.created_at)
    db.add(ComplaintStatusHistory(complaint_id=c.id, status="submitted", note="Complaint received on CommonGround.", changed_by=user.id, by_staff=False))
    db.commit()
    return full(_load(db, c.id), user, db)  # type: ignore[arg-type]


@router.post("/complaints/{complaint_id}/images", response_model=ImageOut, status_code=201)
def add_image(complaint_id: int, file: UploadFile = File(...), user: User = Depends(current_user), db: Session = Depends(get_db)):
    c = _load(db, complaint_id)
    if not c or c.reporter_id != user.id:
        raise HTTPException(404, "Complaint not found")
    if c.status not in EDITABLE_STATUSES:
        raise HTTPException(409, "Photos can only be added before staff start reviewing the complaint")
    if len(c.images) >= MAX_IMAGES:
        raise HTTPException(409, f"At most {MAX_IMAGES} photos per complaint")
    if not _upload_limit.allow(user.id):
        raise HTTPException(429, "Too many uploads. Please try again later.")
    img = ComplaintImage(complaint_id=c.id, path=save_image(file, "civic"))
    db.add(img)
    db.commit()
    db.refresh(img)
    return ImageOut(id=img.id, url=f"/uploads/{img.path}")


# ───────────── read ─────────────

@router.get("/complaints/mine", response_model=list[ComplaintBrief])
def mine(user: User = Depends(current_user), db: Session = Depends(get_db)):
    rows = list(db.scalars(select(CivicComplaint).where(CivicComplaint.reporter_id == user.id).order_by(CivicComplaint.created_at.desc()).limit(200)
                           .options(selectinload(CivicComplaint.images))))
    sc = _support_counts(db, [r.id for r in rows])
    return [brief(r, user, sc) for r in rows]


@router.get("/complaints/by-ref/{reference}", response_model=ComplaintOut)
def by_reference(reference: str, user: User = Depends(current_user), db: Session = Depends(get_db)):
    ref = reference.strip().upper()[:24]
    cid = db.scalar(select(CivicComplaint.id).where(CivicComplaint.reference == ref))
    c = _load(db, cid) if cid else None
    if not _public_visible(c, user):
        raise HTTPException(404, "No complaint found with that reference number")
    return full(c, user, db)  # type: ignore[arg-type]


@router.get("/complaints", response_model=list[ComplaintBrief])
def list_public(
    category: str | None = None,
    status: str | None = Query(None, pattern="^(submitted|under_review|in_progress|forwarded|resolved|rejected)$"),
    q: str | None = Query(None, max_length=100),
    ward: str | None = Query(None, max_length=80),
    sort: str = Query("newest", pattern="^(newest|support)$"),
    min_lat: float | None = Query(None, ge=-90, le=90), max_lat: float | None = Query(None, ge=-90, le=90),
    min_lng: float | None = Query(None, ge=-180, le=180), max_lng: float | None = Query(None, ge=-180, le=180),
    limit: int = Query(100, ge=1, le=300), offset: int = Query(0, ge=0),
    user: User = Depends(current_user), db: Session = Depends(get_db),
):
    """Community-visible complaints (used by the list and the issue map). Closed/non-actionable ones are hidden."""
    stmt = select(CivicComplaint).where(CivicComplaint.status != "rejected")
    if category:
        stmt = stmt.where(CivicComplaint.category == category)
    if status:
        stmt = stmt.where(CivicComplaint.status == status)
    if ward:
        stmt = stmt.where(func.lower(CivicComplaint.ward) == ward.strip().lower())
    if q:
        p = like_pattern(q)
        stmt = stmt.where(or_(CivicComplaint.title.ilike(p, escape="\\"), CivicComplaint.reference.ilike(p, escape="\\")))
    if None not in (min_lat, max_lat, min_lng, max_lng):
        stmt = stmt.where(CivicComplaint.latitude.between(min_lat, max_lat), CivicComplaint.longitude.between(min_lng, max_lng))
    rows = list(db.scalars(stmt.order_by(CivicComplaint.created_at.desc(), CivicComplaint.id.desc()).limit(limit).offset(offset).options(selectinload(CivicComplaint.images))))
    sc = _support_counts(db, [r.id for r in rows])
    out = [brief(r, user, sc) for r in rows]
    if sort == "support":
        out.sort(key=lambda b: b.support_count, reverse=True)
    return out


@router.get("/complaints/{complaint_id}", response_model=ComplaintOut)
def detail(complaint_id: int, user: User = Depends(current_user), db: Session = Depends(get_db)):
    c = _load(db, complaint_id)
    if not _public_visible(c, user):
        raise HTTPException(404, "Complaint not found")
    return full(c, user, db)  # type: ignore[arg-type]


# ───────────── community support ─────────────

@router.post("/complaints/{complaint_id}/support", status_code=204)
def support(complaint_id: int, user: User = Depends(current_user), db: Session = Depends(get_db)):
    c = db.get(CivicComplaint, complaint_id)
    if not _public_visible(c, user) or c is None:
        raise HTTPException(404, "Complaint not found")
    if c.reporter_id == user.id:
        raise HTTPException(400, "You reported this complaint; it already counts as yours")
    if c.status in ("resolved", "rejected"):
        raise HTTPException(409, "This complaint is closed")
    if not _support_limit.allow(user.id):
        raise HTTPException(429, "Too many requests. Please slow down.")
    if not db.scalar(select(ComplaintSupport.id).where(ComplaintSupport.complaint_id == c.id, ComplaintSupport.user_id == user.id)):
        db.add(ComplaintSupport(complaint_id=c.id, user_id=user.id))
        db.commit()


@router.delete("/complaints/{complaint_id}/support", status_code=204)
def unsupport(complaint_id: int, user: User = Depends(current_user), db: Session = Depends(get_db)):
    row = db.scalar(select(ComplaintSupport).where(ComplaintSupport.complaint_id == complaint_id, ComplaintSupport.user_id == user.id))
    if row:
        db.delete(row)
        db.commit()
