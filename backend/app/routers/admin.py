# COMMONGROUND — Copyright (c) 2026 Shaik Mudwar Masood. All rights reserved.
"""Administration API. Every route depends on require_staff / require_admin, so authorization is enforced on the server;
hiding the /admin pages in the UI is only a convenience.

- Moderators (and admins): content moderation, civic complaint status.
- Admins only: user management, contact directory, audit log.
- Every mutating action writes an audit-log row in the same transaction.
- Roles can only be changed here. There is no self-service or public way to obtain a role; the first admin is created
  from the command line (python -m app.cli create-admin).
"""
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field, field_validator
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session, selectinload

from ..database import get_db
from ..models import AuditLog, CivicComplaint, CivicContact, ComplaintStatusHistory, HelpRequest, Listing, User, utcnow
from ..security import require_admin, require_staff
from ..services.audit import audit, notify
from ..services.civic_logic import CATEGORIES, STATUS_LABELS, valid_transition
from ..services.search_text import like_pattern

router = APIRouter(prefix="/admin", tags=["admin"])


# ───────────── overview ─────────────

@router.get("/overview")
def overview(user: User = Depends(require_staff), db: Session = Depends(get_db)):
    def count(model, *cond):
        return db.scalar(select(func.count()).select_from(model).where(*cond)) or 0

    generated_at = utcnow().replace(microsecond=0)
    return {
        "role": user.role,
        "users": {"total": count(User), "active": count(User, User.is_active.is_(True)), "staff": count(User, User.role != "user")},
        "requests": dict(db.execute(select(HelpRequest.status, func.count()).group_by(HelpRequest.status)).all()),
        "listings": dict(db.execute(select(Listing.status, func.count()).group_by(Listing.status)).all()),
        "complaints": dict(db.execute(select(CivicComplaint.status, func.count()).group_by(CivicComplaint.status)).all()),
        "contacts": count(CivicContact, CivicContact.is_active.is_(True)),
        "generated_at": generated_at,
    }


# ───────────── users (admin only) ─────────────

class AdminUserOut(BaseModel):
    id: int
    name: str
    email: str
    role: str
    is_active: bool
    verification_status: str
    credits: int
    completed_tasks: int
    joined_at: datetime


class UserPatch(BaseModel):
    role: str | None = Field(None, pattern="^(user|moderator|admin)$")
    is_active: bool | None = None
    verification_status: str | None = Field(None, pattern="^(email|id_verified)$")


def _user_out(u: User) -> AdminUserOut:
    return AdminUserOut(id=u.id, name=u.name, email=u.email, role=u.role, is_active=u.is_active,
                        verification_status=u.verification_status, credits=u.credits, completed_tasks=u.completed_tasks, joined_at=u.joined_at)


@router.get("/users", response_model=list[AdminUserOut])
def list_users(
    q: str | None = Query(None, max_length=100), role: str | None = Query(None, pattern="^(user|moderator|admin)$"),
    active: bool | None = None, limit: int = Query(50, ge=1, le=200), offset: int = Query(0, ge=0),
    admin: User = Depends(require_admin), db: Session = Depends(get_db),
):
    stmt = select(User)
    if q:
        p = like_pattern(q)
        stmt = stmt.where(or_(User.name.ilike(p, escape="\\"), User.email.ilike(p, escape="\\")))
    if role:
        stmt = stmt.where(User.role == role)
    if active is not None:
        stmt = stmt.where(User.is_active.is_(active))
    return [_user_out(u) for u in db.scalars(stmt.order_by(User.id.desc()).limit(limit).offset(offset))]


@router.patch("/users/{user_id}", response_model=AdminUserOut)
def patch_user(user_id: int, body: UserPatch, admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    target = db.get(User, user_id)
    if not target:
        raise HTTPException(404, "User not found")
    changes = body.model_dump(exclude_unset=True)
    if target.id == admin.id and (changes.get("role", "admin") != "admin" or changes.get("is_active") is False):
        raise HTTPException(400, "You cannot remove your own admin role or deactivate your own account")
    demoting = target.role == "admin" and changes.get("role", "admin") != "admin"
    deactivating = target.role == "admin" and changes.get("is_active") is False
    if demoting or deactivating:
        other_admins = db.scalar(select(func.count()).select_from(User).where(User.role == "admin", User.is_active.is_(True), User.id != target.id)) or 0
        if other_admins == 0:
            raise HTTPException(409, "At least one active administrator must remain")
    before = {k: getattr(target, k) for k in changes}
    for k, v in changes.items():
        setattr(target, k, v)
    audit(db, admin, "user.update", "user", target.id, before=before, after=changes, target_email=target.email)
    if "role" in changes and changes["role"] != before["role"]:
        notify(db, target.id, "role_changed", "Your account role changed", f"You are now: {changes['role']}.", "/profile")
    db.commit()
    return _user_out(target)


# ───────────── community moderation ─────────────

class ModerateIn(BaseModel):
    action: str = Field(pattern="^(remove|restore)$")
    reason: str = Field("", max_length=300)

    @field_validator("reason")
    @classmethod
    def _strip(cls, v: str) -> str:
        return v.strip()


@router.get("/requests")
def list_requests(
    status: str | None = Query(None, pattern="^(open|accepted|in_progress|completed|removed)$"),
    q: str | None = Query(None, max_length=100), limit: int = Query(50, ge=1, le=200), offset: int = Query(0, ge=0),
    staff: User = Depends(require_staff), db: Session = Depends(get_db),
):
    stmt = select(HelpRequest, User.name).join(User, User.id == HelpRequest.author_id)
    if status:
        stmt = stmt.where(HelpRequest.status == status)
    if q:
        p = like_pattern(q)
        stmt = stmt.where(or_(HelpRequest.title.ilike(p, escape="\\"), HelpRequest.description.ilike(p, escape="\\")))
    rows = db.execute(stmt.order_by(HelpRequest.created_at.desc()).limit(limit).offset(offset)).all()
    return [{"id": r.id, "title": r.title, "category": r.category, "status": r.status, "privacy": r.privacy, "author_id": r.author_id,
             "author_name": n, "created_at": r.created_at} for r, n in rows]


@router.patch("/requests/{request_id}/moderate")
def moderate_request(request_id: int, body: ModerateIn, staff: User = Depends(require_staff), db: Session = Depends(get_db)):
    r = db.get(HelpRequest, request_id)
    if not r:
        raise HTTPException(404, "Request not found")
    if body.action == "remove":
        if r.status != "open":
            raise HTTPException(409, "Only open requests can be removed. Accepted or completed work is part of the members' records.")
        r.status = "removed"
        notify(db, r.author_id, "moderation", "Your request was removed", body.reason or "It did not meet community guidelines.", "/profile")
    else:
        if r.status != "removed":
            raise HTTPException(409, "Request is not removed")
        r.status = "open"
    audit(db, staff, f"request.{body.action}", "help_request", r.id, reason=body.reason, title=r.title)
    db.commit()
    return {"id": r.id, "status": r.status}


# ───────────── marketplace moderation ─────────────

@router.get("/listings")
def list_listings(
    status: str | None = Query(None, pattern="^(active|reserved|sold|hidden|removed)$"),
    q: str | None = Query(None, max_length=100), limit: int = Query(50, ge=1, le=200), offset: int = Query(0, ge=0),
    staff: User = Depends(require_staff), db: Session = Depends(get_db),
):
    stmt = select(Listing, User.name).join(User, User.id == Listing.seller_id)
    if status:
        stmt = stmt.where(Listing.status == status)
    if q:
        stmt = stmt.where(Listing.title.ilike(like_pattern(q), escape="\\"))
    rows = db.execute(stmt.order_by(Listing.created_at.desc()).limit(limit).offset(offset)).all()
    return [{"id": l.id, "title": l.title, "category": l.category, "price": l.price, "status": l.status, "seller_id": l.seller_id,
             "seller_name": n, "is_demo": l.is_demo, "moderation_reason": l.moderation_reason, "created_at": l.created_at} for l, n in rows]


@router.patch("/listings/{listing_id}/moderate")
def moderate_listing(listing_id: int, body: ModerateIn, staff: User = Depends(require_staff), db: Session = Depends(get_db)):
    l = db.get(Listing, listing_id)
    if not l:
        raise HTTPException(404, "Listing not found")
    if body.action == "remove":
        if not body.reason:
            raise HTTPException(422, "A reason is required when removing a listing")
        l.status, l.moderation_reason = "removed", body.reason
        notify(db, l.seller_id, "moderation", f"Your listing “{l.title}” was removed", body.reason, "/lolex/seller")
    else:
        if l.status != "removed":
            raise HTTPException(409, "Listing is not removed")
        l.status, l.moderation_reason = "hidden", ""  # restored as hidden: the seller decides when to publish again
        notify(db, l.seller_id, "moderation", f"Your listing “{l.title}” was restored", "It is hidden until you publish it again.", "/lolex/seller")
    audit(db, staff, f"listing.{body.action}", "listing", l.id, reason=body.reason, title=l.title)
    db.commit()
    return {"id": l.id, "status": l.status}


# ───────────── civic complaints ─────────────

class StatusChange(BaseModel):
    status: str
    note: str = Field("", max_length=500)


@router.get("/complaints")
def list_complaints(
    status: str | None = None, category: str | None = None, q: str | None = Query(None, max_length=100),
    limit: int = Query(50, ge=1, le=200), offset: int = Query(0, ge=0),
    staff: User = Depends(require_staff), db: Session = Depends(get_db),
):
    stmt = select(CivicComplaint, User.name).join(User, User.id == CivicComplaint.reporter_id)
    if status:
        stmt = stmt.where(CivicComplaint.status == status)
    if category:
        stmt = stmt.where(CivicComplaint.category == category)
    if q:
        p = like_pattern(q)
        stmt = stmt.where(or_(CivicComplaint.title.ilike(p, escape="\\"), CivicComplaint.reference.ilike(p, escape="\\")))
    rows = db.execute(stmt.order_by(CivicComplaint.created_at.desc()).limit(limit).offset(offset)).all()
    return [{"id": c.id, "reference": c.reference, "title": c.title, "category": c.category, "category_label": CATEGORIES.get(c.category, c.category),
             "status": c.status, "status_label": STATUS_LABELS.get(c.status, c.status), "ward": c.ward, "reporter_name": n,
             "created_at": c.created_at} for c, n in rows]


@router.patch("/complaints/{complaint_id}/status")
def set_complaint_status(complaint_id: int, body: StatusChange, staff: User = Depends(require_staff), db: Session = Depends(get_db)):
    c = db.scalar(select(CivicComplaint).where(CivicComplaint.id == complaint_id).options(selectinload(CivicComplaint.history)))
    if not c:
        raise HTTPException(404, "Complaint not found")
    note = body.note.strip()
    if not valid_transition(c.status, body.status):
        raise HTTPException(409, f"Cannot move a complaint from “{c.status}” to “{body.status}”")
    # Truthfulness guard: "forwarded" and final outcomes must say what actually happened.
    if body.status in ("forwarded", "resolved", "rejected") and len(note) < 10:
        raise HTTPException(422, "Add a note explaining what was done (who it was forwarded to, how it was resolved, or why it was closed)")
    old = c.status
    c.status = body.status
    c.updated_at = utcnow()
    db.add(ComplaintStatusHistory(complaint_id=c.id, status=body.status, note=note, changed_by=staff.id, by_staff=True))
    notify(db, c.reporter_id, "civic_status", f"{c.reference}: {STATUS_LABELS[body.status]}", note[:200], f"/civic/complaints/{c.id}")
    audit(db, staff, "complaint.status", "complaint", c.id, reference=c.reference, old=old, new=body.status, note=note)
    db.commit()
    return {"id": c.id, "reference": c.reference, "status": c.status}


# ───────────── contact directory (admin only) ─────────────

class ContactIn(BaseModel):
    department: str = Field(min_length=2, max_length=160)
    role_title: str = Field("", max_length=160)
    phone: str = Field("", max_length=40)
    email: str = Field("", max_length=160)
    address: str = Field("", max_length=300)
    source_url: str = Field(min_length=8, max_length=300, pattern=r"^https?://")  # an official source is mandatory
    is_active: bool = True


def _contact_dict(c: CivicContact) -> dict:
    return {"id": c.id, "department": c.department, "role_title": c.role_title, "phone": c.phone, "email": c.email, "address": c.address,
            "source_url": c.source_url, "verified_at": c.verified_at, "is_active": c.is_active}


@router.get("/contacts")
def list_contacts(admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    return [_contact_dict(c) for c in db.scalars(select(CivicContact).order_by(CivicContact.department))]


@router.post("/contacts", status_code=201)
def create_contact(body: ContactIn, admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    c = CivicContact(**body.model_dump(), verified_at=utcnow())
    db.add(c)
    db.flush()
    audit(db, admin, "contact.create", "contact", c.id, department=c.department, source_url=c.source_url)
    db.commit()
    return _contact_dict(c)


@router.put("/contacts/{contact_id}")
def update_contact(contact_id: int, body: ContactIn, admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    c = db.get(CivicContact, contact_id)
    if not c:
        raise HTTPException(404, "Contact not found")
    for k, v in body.model_dump().items():
        setattr(c, k, v)
    c.verified_at = utcnow()  # re-saving asserts the entry was re-checked against its source
    audit(db, admin, "contact.update", "contact", c.id, department=c.department)
    db.commit()
    return _contact_dict(c)


@router.delete("/contacts/{contact_id}", status_code=204)
def delete_contact(contact_id: int, admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    c = db.get(CivicContact, contact_id)
    if not c:
        raise HTTPException(404, "Contact not found")
    audit(db, admin, "contact.delete", "contact", c.id, department=c.department)
    db.delete(c)
    db.commit()


# ───────────── audit log (admin only, read-only) ─────────────

@router.get("/audit-logs")
def audit_logs(
    action: str | None = Query(None, max_length=80), limit: int = Query(50, ge=1, le=200), offset: int = Query(0, ge=0),
    admin: User = Depends(require_admin), db: Session = Depends(get_db),
):
    stmt = select(AuditLog)
    if action:
        stmt = stmt.where(AuditLog.action.startswith(action))
    return [{"id": a.id, "actor": a.actor_label, "action": a.action, "target_type": a.target_type, "target_id": a.target_id,
             "detail": a.detail, "created_at": a.created_at} for a in db.scalars(stmt.order_by(AuditLog.id.desc()).limit(limit).offset(offset))]
