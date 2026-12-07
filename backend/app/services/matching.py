# COMMONGROUND — Copyright (c) 2026 Shaik Mudwar Masood. All rights reserved.
"""Skill + location + availability + reputation matching, with human-readable reasons."""
import math
import re

from ..models import HelpRequest, User
from .geo import haversine_km  # noqa: F401  (re-exported: other modules import it from here)

CATEGORY_RULES: list[tuple[str, str, list[str]]] = [
    (r"python|code|laptop|wifi|computer|website|excel", "Tech Help", ["Python", "Troubleshooting"]),
    (r"math|exam|homework|teach|tutor|english", "Tutoring", ["Teaching", "Mathematics"]),
    (r"garden|plant|soil|compost", "Gardening", ["Gardening"]),
    (r"fix|repair|leak|plumb|electric", "Repairs", ["Repairs"]),
    (r"phone|video call|senior|grand", "Digital Assistance", ["Teaching", "Patience"]),
]


def suggest(text: str) -> tuple[str | None, list[str]]:
    t = text.lower()
    for pattern, category, skills in CATEGORY_RULES:
        if re.search(pattern, t):
            return category, skills
    return None, []


def score_helper(req: HelpRequest, helper: User) -> tuple[int, float, list[str]] | None:
    """Return (percent, distance_km, reasons) or None when the helper is out of range."""
    if helper.latitude is None or helper.longitude is None:
        return None
    dist = haversine_km(req.latitude, req.longitude, helper.latitude, helper.longitude)
    if dist > min(req.radius_km, helper.service_radius):
        return None

    reasons: list[str] = []
    needed = req.required_skill.strip().lower()
    skill_hit = bool(needed) and any(needed == s.lower() for s in helper.skills)
    skill_score = 1.0 if skill_hit else (0.3 if not needed else 0.0)
    if skill_hit:
        reasons.append(f"Strong {req.required_skill} Skill Match")

    dist_score = max(0.0, 1 - dist / max(req.radius_km, 1))
    if dist <= 2:
        reasons.append("Within 2 km")
    elif dist <= 5:
        reasons.append(f"Within {math.ceil(dist)} km")

    avail = helper.availability or {}
    avail_score = 1.0 if avail.get("slots") else 0.5
    if "Evening" in (avail.get("slots") or []):
        reasons.append("Available This Evening")

    rep = (helper.trust_score / 100 + helper.rating / 5) / 2
    if helper.trust_score >= 90 or helper.rating >= 4.8:
        reasons.append("Excellent Community Reputation")

    percent = round(100 * (0.45 * skill_score + 0.25 * dist_score + 0.10 * avail_score + 0.20 * rep))
    return min(percent, 99), dist, reasons
