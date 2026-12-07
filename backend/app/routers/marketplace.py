# COMMONGROUND — Copyright (c) 2026 Shaik Mudwar Masood. All rights reserved.
"""LOLEX marketplace API.

Authorization model (enforced here, on the server):
- Anyone signed in can browse active/reserved listings, wishlist, and send enquiries.
- Only a listing's seller can edit, delete, change status, manage photos, or read/answer its enquiries.
- Listings removed by moderators (status "removed") are invisible to the public and cannot be re-activated by the seller.
- No payments are processed; no contact details are exposed (enquiries are answered in-app).
"""
from datetime import datetime

from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile
from pydantic import BaseModel, ConfigDict, Field, field_validator
from sqlalchemy import delete, func, or_, select
from sqlalchemy.orm import Session, selectinload

from ..database import get_db
from ..models import Enquiry, Listing, ListingImage, User, WishlistItem, utcnow
from ..security import current_user
from ..services.assistant.ratelimit import RateLimiter
from ..services.audit import notify
from ..services.search_text import like_pattern
from ..services.uploads import delete_file, save_image

router = APIRouter(prefix="/lolex", tags=["lolex"])

CATEGORIES = {
    "electronics": ["laptop", "phone", "tv", "appliance", "camera", "audio", "accessory", "other"],
    "vehicles": ["car", "bike", "scooter", "auto", "bicycle", "commercial", "other"],
    "properties": ["house", "apartment", "land", "shop", "pg", "other"],
}
PUBLIC_STATUSES = ("active", "reserved")
SELLER_STATUSES = ("active", "reserved", "sold", "hidden")
MAX_IMAGES = 8

_create_limit = RateLimiter(limit=20, window_s=3600)
_enquiry_limit = RateLimiter(limit=15, window_s=3600)
_upload_limit = RateLimiter(limit=60, window_s=3600)


# ───────────── schemas ─────────────

class ListingIn(BaseModel):
    category: str = Field(pattern="^(electronics|vehicles|properties)$")
    sub_type: str = Field("other", max_length=40)
    title: str = Field(min_length=3, max_length=160)
    description: str = Field("", max_length=5000)
    price: int = Field(ge=0, le=10_000_000_000)
    offer_type: str = Field("sale", pattern="^(sale|rent)$")
    condition: str = Field("used", pattern="^(new|like_new|used|n/a)$")
    brand: str = Field("", max_length=80)
    year: int | None = Field(None, ge=1950, le=2100)
    bedrooms: int | None = Field(None, ge=0, le=50)
    location_text: str = Field("", max_length=200)
    latitude: float | None = Field(None, ge=-90, le=90)
    longitude: float | None = Field(None, ge=-180, le=180)
    attributes: dict = Field(default_factory=dict)

    @field_validator("attributes")
    @classmethod
    def _small_attrs(cls, v: dict) -> dict:
        if len(v) > 20:
            raise ValueError("at most 20 attributes")
        for k, val in v.items():
            if not isinstance(k, str) or len(k) > 40:
                raise ValueError("attribute names must be short text")
            if not isinstance(val, (str, int, float, bool)) or (isinstance(val, str) and len(val) > 200):
                raise ValueError("attribute values must be short text, numbers or booleans")
        return v

    @field_validator("title", "description", "brand", "location_text", "sub_type")
    @classmethod
    def _strip(cls, v: str) -> str:
        return v.strip()


class StatusIn(BaseModel):
    status: str = Field(pattern="^(active|reserved|sold|hidden)$")


class EnquiryIn(BaseModel):
    message: str = Field(min_length=5, max_length=1000)


class ReplyIn(BaseModel):
    reply: str = Field(min_length=1, max_length=1000)


class EnquiryStatusIn(BaseModel):
    status: str = Field(pattern="^(read|closed)$")


class ImageOut(BaseModel):
    id: int
    url: str


class ListingOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    seller_id: int
    seller_name: str
    category: str
    sub_type: str
    title: str
    description: str
    price: int
    offer_type: str
    condition: str
    brand: str
    year: int | None
    bedrooms: int | None
    location_text: str
    latitude: float | None
    longitude: float | None
    attributes: dict
    status: str
    is_demo: bool
    views: int
    created_at: datetime
    updated_at: datetime
    images: list[ImageOut]
    wishlisted: bool = False
    is_owner: bool = False
    enquiry_count: int | None = None  # only filled for the owner
    moderation_reason: str | None = None  # only filled for the owner


class ListingPage(BaseModel):
    items: list[ListingOut]
    total: int


class EnquiryOut(BaseModel):
    id: int
    listing_id: int
    listing_title: str
    buyer_name: str | None = None  # only seen by the seller
    message: str
    status: str
    seller_reply: str
    replied_at: datetime | None
    created_at: datetime


# ───────────── helpers ─────────────

def _is_staff(u: User) -> bool:
    return u.role in ("moderator", "admin")


def listing_out(l: Listing, user: User, wishlisted: set[int] | None = None, enquiry_count: int | None = None) -> ListingOut:
    owner = l.seller_id == user.id
    return ListingOut(
        id=l.id, seller_id=l.seller_id, seller_name=l.seller.name if l.seller else "Member", category=l.category,
        sub_type=l.sub_type, title=l.title, description=l.description, price=l.price, offer_type=l.offer_type,
        condition=l.condition, brand=l.brand, year=l.year, bedrooms=l.bedrooms, location_text=l.location_text,
        latitude=l.latitude, longitude=l.longitude, attributes=l.attributes or {}, status=l.status, is_demo=l.is_demo,
        views=l.views, created_at=l.created_at, updated_at=l.updated_at,
        images=[ImageOut(id=i.id, url=f"/uploads/{i.path}") for i in l.images],
        wishlisted=bool(wishlisted and l.id in wishlisted), is_owner=owner,
        enquiry_count=enquiry_count if owner else None,
        moderation_reason=(l.moderation_reason or None) if owner else None,
    )


def _wishlist_ids(db: Session, user: User, ids: list[int]) -> set[int]:
    if not ids:
        return set()
    return set(db.scalars(select(WishlistItem.listing_id).where(WishlistItem.user_id == user.id, WishlistItem.listing_id.in_(ids))))


def _owned(db: Session, listing_id: int, user: User) -> Listing:
    """404 (not 403) for someone else's listing, so existence is not revealed."""
    l = db.get(Listing, listing_id)
    if not l or l.seller_id != user.id:
        raise HTTPException(404, "Listing not found")
    return l


def _editable(l: Listing) -> None:
    if l.status == "removed":
        raise HTTPException(403, "This listing was removed by a moderator and cannot be changed")


def _check_sub_type(body: ListingIn) -> None:
    if body.sub_type not in CATEGORIES[body.category]:
        raise HTTPException(422, f"sub_type must be one of: {', '.join(CATEGORIES[body.category])}")


def _visible(l: Listing | None, user: User) -> bool:
    if not l:
        return False
    if l.status in PUBLIC_STATUSES or l.status == "sold":
        return True
    return l.seller_id == user.id or _is_staff(user)


# ───────────── browse ─────────────

@router.get("/categories")
def categories(db: Session = Depends(get_db)):
    counts = dict(db.execute(
        select(Listing.category, func.count()).where(Listing.status.in_(PUBLIC_STATUSES)).group_by(Listing.category)
    ).all())
    return [{"id": c, "sub_types": subs, "count": counts.get(c, 0)} for c, subs in CATEGORIES.items()]


@router.get("/listings", response_model=ListingPage)
def browse(
    q: str | None = Query(None, max_length=100),
    category: str | None = Query(None, pattern="^(electronics|vehicles|properties)$"),
    sub_type: str | None = Query(None, max_length=40),
    offer_type: str | None = Query(None, pattern="^(sale|rent)$"),
    condition: str | None = Query(None, pattern="^(new|like_new|used|n/a)$"),
    brand: str | None = Query(None, max_length=80),
    location: str | None = Query(None, max_length=100),
    min_price: int | None = Query(None, ge=0),
    max_price: int | None = Query(None, ge=0),
    min_year: int | None = Query(None, ge=1950, le=2100),
    min_bedrooms: int | None = Query(None, ge=0, le=50),
    sort: str = Query("newest", pattern="^(newest|price_asc|price_desc|popular)$"),
    limit: int = Query(24, ge=1, le=60),
    offset: int = Query(0, ge=0),
    user: User = Depends(current_user),
    db: Session = Depends(get_db),
):
    cond = [Listing.status.in_(PUBLIC_STATUSES)]
    if q:
        p = like_pattern(q)
        cond.append(or_(Listing.title.ilike(p, escape="\\"), Listing.description.ilike(p, escape="\\"), Listing.brand.ilike(p, escape="\\")))
    if category:
        cond.append(Listing.category == category)
    if sub_type:
        cond.append(Listing.sub_type == sub_type)
    if offer_type:
        cond.append(Listing.offer_type == offer_type)
    if condition:
        cond.append(Listing.condition == condition)
    if brand:
        cond.append(Listing.brand.ilike(like_pattern(brand), escape="\\"))
    if location:
        cond.append(Listing.location_text.ilike(like_pattern(location), escape="\\"))
    if min_price is not None:
        cond.append(Listing.price >= min_price)
    if max_price is not None:
        cond.append(Listing.price <= max_price)
    if min_year is not None:
        cond.append(Listing.year >= min_year)
    if min_bedrooms is not None:
        cond.append(Listing.bedrooms >= min_bedrooms)

    order = {
        "newest": (Listing.created_at.desc(), Listing.id.desc()),
        "price_asc": (Listing.price.asc(), Listing.id.desc()),
        "price_desc": (Listing.price.desc(), Listing.id.desc()),
        "popular": (Listing.views.desc(), Listing.id.desc()),
    }[sort]
    total = db.scalar(select(func.count()).select_from(Listing).where(*cond)) or 0
    rows = list(db.scalars(
        select(Listing).where(*cond).order_by(*order).limit(limit).offset(offset)
        .options(selectinload(Listing.images), selectinload(Listing.seller))
    ))
    wl = _wishlist_ids(db, user, [r.id for r in rows])
    return ListingPage(items=[listing_out(r, user, wl) for r in rows], total=total)


# ───────────── create / read / update / delete ─────────────

@router.post("/listings", response_model=ListingOut, status_code=201)
def create_listing(body: ListingIn, user: User = Depends(current_user), db: Session = Depends(get_db)):
    if not _create_limit.allow(user.id):
        raise HTTPException(429, "You are posting too quickly. Please try again later.")
    _check_sub_type(body)
    l = Listing(seller_id=user.id, **body.model_dump())
    db.add(l)
    db.commit()
    db.refresh(l)
    return listing_out(l, user)


# Static paths are declared before /listings/{listing_id} so they are never captured as an id.
@router.get("/wishlist", response_model=list[ListingOut])
def my_wishlist(user: User = Depends(current_user), db: Session = Depends(get_db)):
    rows = list(db.scalars(
        select(Listing).join(WishlistItem, WishlistItem.listing_id == Listing.id)
        .where(WishlistItem.user_id == user.id, Listing.status.in_(PUBLIC_STATUSES + ("sold",)))
        .order_by(WishlistItem.created_at.desc()).limit(200)
        .options(selectinload(Listing.images), selectinload(Listing.seller))
    ))
    return [listing_out(r, user, {r.id for r in rows}) for r in rows]


@router.get("/seller/summary")
def seller_summary(user: User = Depends(current_user), db: Session = Depends(get_db)):
    by_status = dict(db.execute(select(Listing.status, func.count()).where(Listing.seller_id == user.id).group_by(Listing.status)).all())
    views = db.scalar(select(func.coalesce(func.sum(Listing.views), 0)).where(Listing.seller_id == user.id)) or 0
    new_enq = db.scalar(
        select(func.count()).select_from(Enquiry).join(Listing, Listing.id == Enquiry.listing_id)
        .where(Listing.seller_id == user.id, Enquiry.status == "new")
    ) or 0
    saves = db.scalar(
        select(func.count()).select_from(WishlistItem).join(Listing, Listing.id == WishlistItem.listing_id).where(Listing.seller_id == user.id)
    ) or 0
    return {"by_status": by_status, "total": sum(by_status.values()), "views": int(views), "new_enquiries": new_enq, "saves": saves}


@router.get("/seller/listings", response_model=list[ListingOut])
def seller_listings(
    status: str | None = Query(None, pattern="^(active|reserved|sold|hidden|removed)$"),
    user: User = Depends(current_user), db: Session = Depends(get_db),
):
    stmt = select(Listing).where(Listing.seller_id == user.id)
    if status:
        stmt = stmt.where(Listing.status == status)
    rows = list(db.scalars(stmt.order_by(Listing.created_at.desc()).limit(200).options(selectinload(Listing.images), selectinload(Listing.seller))))
    counts = dict(db.execute(
        select(Enquiry.listing_id, func.count()).where(Enquiry.listing_id.in_([r.id for r in rows] or [0])).group_by(Enquiry.listing_id)
    ).all())
    return [listing_out(r, user, None, counts.get(r.id, 0)) for r in rows]


@router.get("/seller/enquiries", response_model=list[EnquiryOut])
def seller_enquiries(user: User = Depends(current_user), db: Session = Depends(get_db)):
    rows = db.execute(
        select(Enquiry, Listing.title, User.name).join(Listing, Listing.id == Enquiry.listing_id)
        .join(User, User.id == Enquiry.buyer_id).where(Listing.seller_id == user.id)
        .order_by(Enquiry.created_at.desc()).limit(200)
    ).all()
    return [EnquiryOut(id=e.id, listing_id=e.listing_id, listing_title=t, buyer_name=n, message=e.message, status=e.status,
                       seller_reply=e.seller_reply, replied_at=e.replied_at, created_at=e.created_at) for e, t, n in rows]


@router.get("/my-enquiries", response_model=list[EnquiryOut])
def my_enquiries(user: User = Depends(current_user), db: Session = Depends(get_db)):
    rows = db.execute(
        select(Enquiry, Listing.title).join(Listing, Listing.id == Enquiry.listing_id)
        .where(Enquiry.buyer_id == user.id).order_by(Enquiry.created_at.desc()).limit(200)
    ).all()
    return [EnquiryOut(id=e.id, listing_id=e.listing_id, listing_title=t, message=e.message, status=e.status,
                       seller_reply=e.seller_reply, replied_at=e.replied_at, created_at=e.created_at) for e, t in rows]


@router.post("/enquiries/{enquiry_id}/reply", response_model=EnquiryOut)
def reply_enquiry(enquiry_id: int, body: ReplyIn, user: User = Depends(current_user), db: Session = Depends(get_db)):
    e = db.get(Enquiry, enquiry_id)
    l = db.get(Listing, e.listing_id) if e else None
    if not e or not l or l.seller_id != user.id:
        raise HTTPException(404, "Enquiry not found")
    e.seller_reply, e.replied_at, e.status = body.reply.strip(), utcnow(), "replied"
    notify(db, e.buyer_id, "lolex_reply", f"Reply about “{l.title}”", body.reply.strip()[:200], f"/lolex/listings/{l.id}")
    db.commit()
    return EnquiryOut(id=e.id, listing_id=l.id, listing_title=l.title, buyer_name=None, message=e.message, status=e.status,
                      seller_reply=e.seller_reply, replied_at=e.replied_at, created_at=e.created_at)


@router.patch("/enquiries/{enquiry_id}", response_model=EnquiryOut)
def set_enquiry_status(enquiry_id: int, body: EnquiryStatusIn, user: User = Depends(current_user), db: Session = Depends(get_db)):
    e = db.get(Enquiry, enquiry_id)
    l = db.get(Listing, e.listing_id) if e else None
    if not e or not l or l.seller_id != user.id:
        raise HTTPException(404, "Enquiry not found")
    e.status = body.status
    db.commit()
    return EnquiryOut(id=e.id, listing_id=l.id, listing_title=l.title, buyer_name=None, message=e.message, status=e.status,
                      seller_reply=e.seller_reply, replied_at=e.replied_at, created_at=e.created_at)


@router.get("/listings/{listing_id}", response_model=ListingOut)
def get_listing(listing_id: int, user: User = Depends(current_user), db: Session = Depends(get_db)):
    l = db.scalar(select(Listing).where(Listing.id == listing_id).options(selectinload(Listing.images), selectinload(Listing.seller)))
    if not _visible(l, user):
        raise HTTPException(404, "Listing not found")
    if l.seller_id != user.id:
        l.views += 1  # atomic enough for a counter; exact precision is not required
        db.commit()
        db.refresh(l)
    enq = None
    if l.seller_id == user.id:
        enq = db.scalar(select(func.count()).select_from(Enquiry).where(Enquiry.listing_id == l.id))
    return listing_out(l, user, _wishlist_ids(db, user, [l.id]), enq)


@router.put("/listings/{listing_id}", response_model=ListingOut)
def update_listing(listing_id: int, body: ListingIn, user: User = Depends(current_user), db: Session = Depends(get_db)):
    l = _owned(db, listing_id, user)
    _editable(l)
    _check_sub_type(body)
    for k, v in body.model_dump().items():
        setattr(l, k, v)
    db.commit()
    db.refresh(l)
    return listing_out(l, user, _wishlist_ids(db, user, [l.id]))


@router.patch("/listings/{listing_id}/status", response_model=ListingOut)
def set_status(listing_id: int, body: StatusIn, user: User = Depends(current_user), db: Session = Depends(get_db)):
    l = _owned(db, listing_id, user)
    _editable(l)
    l.status = body.status
    db.commit()
    db.refresh(l)
    return listing_out(l, user, _wishlist_ids(db, user, [l.id]))


@router.delete("/listings/{listing_id}", status_code=204)
def delete_listing(listing_id: int, user: User = Depends(current_user), db: Session = Depends(get_db)):
    l = _owned(db, listing_id, user)
    paths = [i.path for i in l.images]
    db.execute(delete(Enquiry).where(Enquiry.listing_id == l.id))
    db.execute(delete(WishlistItem).where(WishlistItem.listing_id == l.id))
    db.delete(l)  # images cascade through the ORM relationship
    db.commit()
    for p in paths:
        delete_file(p)


# ───────────── photos ─────────────

@router.post("/listings/{listing_id}/images", response_model=ImageOut, status_code=201)
def add_image(listing_id: int, file: UploadFile = File(...), user: User = Depends(current_user), db: Session = Depends(get_db)):
    l = _owned(db, listing_id, user)
    _editable(l)
    if not _upload_limit.allow(user.id):
        raise HTTPException(429, "Too many uploads. Please try again later.")
    if len(l.images) >= MAX_IMAGES:
        raise HTTPException(409, f"A listing can have at most {MAX_IMAGES} photos")
    rel = save_image(file, "listings")
    img = ListingImage(listing_id=l.id, path=rel, position=len(l.images))
    db.add(img)
    db.commit()
    db.refresh(img)
    return ImageOut(id=img.id, url=f"/uploads/{img.path}")


@router.delete("/listings/{listing_id}/images/{image_id}", status_code=204)
def remove_image(listing_id: int, image_id: int, user: User = Depends(current_user), db: Session = Depends(get_db)):
    l = _owned(db, listing_id, user)
    _editable(l)
    img = db.get(ListingImage, image_id)
    if not img or img.listing_id != l.id:
        raise HTTPException(404, "Photo not found")
    path = img.path
    db.delete(img)
    db.commit()
    delete_file(path)


# ───────────── wishlist & enquiries ─────────────

@router.post("/listings/{listing_id}/wishlist", status_code=204)
def add_wishlist(listing_id: int, user: User = Depends(current_user), db: Session = Depends(get_db)):
    l = db.get(Listing, listing_id)
    if not _visible(l, user):
        raise HTTPException(404, "Listing not found")
    exists = db.scalar(select(WishlistItem.id).where(WishlistItem.user_id == user.id, WishlistItem.listing_id == listing_id))
    if not exists:
        db.add(WishlistItem(user_id=user.id, listing_id=listing_id))
        db.commit()


@router.delete("/listings/{listing_id}/wishlist", status_code=204)
def remove_wishlist(listing_id: int, user: User = Depends(current_user), db: Session = Depends(get_db)):
    db.execute(delete(WishlistItem).where(WishlistItem.user_id == user.id, WishlistItem.listing_id == listing_id))
    db.commit()


@router.post("/listings/{listing_id}/enquiries", response_model=EnquiryOut, status_code=201)
def send_enquiry(listing_id: int, body: EnquiryIn, user: User = Depends(current_user), db: Session = Depends(get_db)):
    l = db.get(Listing, listing_id)
    if not l or l.status not in PUBLIC_STATUSES:
        raise HTTPException(404, "Listing not found")
    if l.seller_id == user.id:
        raise HTTPException(400, "You cannot enquire about your own listing")
    if not _enquiry_limit.allow(user.id):
        raise HTTPException(429, "Too many enquiries. Please try again later.")
    e = Enquiry(listing_id=l.id, buyer_id=user.id, message=body.message.strip())
    db.add(e)
    notify(db, l.seller_id, "lolex_enquiry", f"New enquiry about “{l.title}”", body.message.strip()[:200], "/lolex/seller")
    db.commit()
    db.refresh(e)
    return EnquiryOut(id=e.id, listing_id=l.id, listing_title=l.title, message=e.message, status=e.status,
                      seller_reply="", replied_at=None, created_at=e.created_at)
