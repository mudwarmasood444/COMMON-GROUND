# COMMONGROUND — Copyright (c) 2026 Shaik Mudwar Masood. All rights reserved.
"""Dependency-free geo helpers (importable without SQLAlchemy so they can be unit-tested anywhere)."""
import math

EARTH_KM = 6371.0
KM_PER_DEG_LAT = 111.32


def haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dphi, dl = p2 - p1, math.radians(lon2 - lon1)
    a = math.sin(dphi / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * EARTH_KM * math.asin(min(1.0, math.sqrt(a)))


def bounding_box(lat: float, lng: float, radius_km: float) -> tuple[float, float, float, float]:
    """(min_lat, max_lat, min_lng, max_lng) that fully contains the circle. Used as an indexed SQL pre-filter so
    only nearby rows are loaded; the exact haversine check still runs on the (small) candidate set."""
    dlat = radius_km / KM_PER_DEG_LAT
    cos = max(math.cos(math.radians(lat)), 0.01)  # avoid blow-up at the poles
    dlng = radius_km / (KM_PER_DEG_LAT * cos)
    return max(-90.0, lat - dlat), min(90.0, lat + dlat), max(-180.0, lng - dlng), min(180.0, lng + dlng)


def round_coord(value: float | None, places: int = 3) -> float | None:
    """~110 m precision. Used for public civic maps so a reporter's exact position is never exposed."""
    return None if value is None else round(value, places)
