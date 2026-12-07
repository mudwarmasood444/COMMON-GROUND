# COMMONGROUND — Copyright (c) 2026 Shaik Mudwar Masood. All rights reserved.
"""Pure (database-free) civic rules, so they can be unit-tested without a server."""
import re
from datetime import datetime

from .geo import haversine_km

CATEGORIES: dict[str, str] = {
    "roads": "Roads & potholes",
    "streetlights": "Street lights",
    "garbage": "Garbage & sanitation",
    "drainage": "Drainage & sewage",
    "water": "Water supply",
    "electricity": "Electricity",
    "parks": "Parks & public spaces",
    "encroachment": "Encroachment",
    "stray_animals": "Stray animals",
    "other": "Other",
}

STATUSES = ("submitted", "under_review", "in_progress", "forwarded", "resolved", "rejected")
# A reporter may add photos only before staff have started working on it.
EDITABLE_STATUSES = ("submitted",)
STATUS_LABELS = {
    "submitted": "Submitted",
    "under_review": "Under review",
    "in_progress": "In progress",
    "forwarded": "Forwarded (staff-confirmed)",
    "resolved": "Resolved",
    "rejected": "Closed / not actionable",
}

DUPLICATE_RADIUS_M = 150
_STOP = {"the", "a", "an", "is", "in", "on", "at", "of", "and", "to", "near", "road", "street", "nellore"}


def reference_number(complaint_id: int, created: datetime) -> str:
    return f"NC-{created.year}-{complaint_id:06d}"


def tokens(text: str) -> set[str]:
    return {w for w in re.findall(r"[\wఀ-౿]+", text.lower()) if len(w) > 2 and w not in _STOP}


def text_similarity(a: str, b: str) -> float:
    ta, tb = tokens(a), tokens(b)
    if not ta or not tb:
        return 0.0
    return len(ta & tb) / len(ta | tb)


def is_probable_duplicate(
    *, new_title: str, new_lat: float | None, new_lng: float | None, new_ward: str,
    old_title: str, old_lat: float | None, old_lng: float | None, old_ward: str,
) -> bool:
    """Same category is checked by the caller. Close by (150 m) with any overlap in wording, or same ward with very
    similar wording. Deliberately conservative: it only SUGGESTS existing complaints; the user decides."""
    sim = text_similarity(new_title, old_title)
    if None not in (new_lat, new_lng, old_lat, old_lng):
        d_m = haversine_km(new_lat, new_lng, old_lat, old_lng) * 1000  # type: ignore[arg-type]
        if d_m <= DUPLICATE_RADIUS_M and (sim >= 0.15 or d_m <= 40):
            return True
    return bool(new_ward) and new_ward.strip().lower() == (old_ward or "").strip().lower() and sim >= 0.5


def valid_transition(old: str, new: str) -> bool:
    """Staff can move a complaint to any valid status except re-opening a closed one without an explicit reopen."""
    if new not in STATUSES:
        return False
    if old in ("resolved", "rejected") and new not in ("under_review",):
        return False
    return old != new
