# COMMONGROUND — Copyright (c) 2026 Shaik Mudwar Masood. All rights reserved.
"""Database-free tests (run anywhere): geo maths, civic rules, upload sniffing, help content, search escaping."""
import os, sys
from datetime import datetime
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

from app.services.civic_logic import CATEGORIES, STATUSES, is_probable_duplicate, reference_number, text_similarity, valid_transition
from app.services.geo import bounding_box, haversine_km, round_coord
from app.services.help_content import ARTICLES, CATEGORIES as HELP_CATS
from app.services.imagetypes import sniff_image
from app.services.search_text import like_pattern

NELLORE = (14.4426, 79.9865)


def test_haversine_and_bbox_contains_circle():
    assert haversine_km(*NELLORE, *NELLORE) == 0
    assert 110 < haversine_km(14.0, 80.0, 15.0, 80.0) < 112          # 1° latitude ≈ 111 km
    lo_lat, hi_lat, lo_lng, hi_lng = bounding_box(*NELLORE, 5)
    # every point exactly 5 km away (N, E, S, W) must be inside the box
    for dlat, dlng in ((0.0449, 0), (-0.0449, 0), (0, 0.0463), (0, -0.0463)):
        assert lo_lat <= NELLORE[0] + dlat <= hi_lat and lo_lng <= NELLORE[1] + dlng <= hi_lng
    assert hi_lat - lo_lat < 0.2                                      # and it is actually small (the whole point)


def test_bbox_is_safe_at_poles_and_clamped():
    a, b, c, d = bounding_box(89.9, 0, 50)
    assert -90 <= a <= b <= 90 and -180 <= c <= d <= 180


def test_round_coord_hides_exact_position():
    assert round_coord(14.442612345) == 14.443
    assert round_coord(None) is None


def test_reference_number_format():
    assert reference_number(123, datetime(2026, 12, 6)) == "NC-2026-000123"


def test_duplicate_detection():
    kw = dict(new_ward="Ward 5", old_ward="Ward 5")
    # same spot, similar wording → duplicate
    assert is_probable_duplicate(new_title="Big pothole near bus stand", new_lat=14.4426, new_lng=79.9865,
                                 old_title="Pothole at bus stand", old_lat=14.4427, old_lng=79.9866, **kw)
    # 2 km away → not a duplicate even with identical wording and a different ward
    assert not is_probable_duplicate(new_title="Pothole at bus stand", new_lat=14.4426, new_lng=79.9865,
                                     old_title="Pothole at bus stand", old_lat=14.4606, old_lng=79.9865, new_ward="A", old_ward="B")
    # no coordinates: only the same ward + very similar wording
    assert is_probable_duplicate(new_title="Garbage pile unattended", new_lat=None, new_lng=None, old_title="Garbage pile unattended again",
                                 old_lat=None, old_lng=None, **kw)
    assert not is_probable_duplicate(new_title="Garbage pile", new_lat=None, new_lng=None, old_title="Street light broken",
                                     old_lat=None, old_lng=None, **kw)
    assert text_similarity("", "anything") == 0.0


def test_status_transitions():
    assert valid_transition("submitted", "under_review")
    assert valid_transition("in_progress", "resolved")
    assert not valid_transition("submitted", "submitted")
    assert not valid_transition("submitted", "bogus")
    assert not valid_transition("resolved", "in_progress")            # closed complaints cannot silently move on
    assert valid_transition("resolved", "under_review")               # explicit re-open is allowed
    assert set(STATUSES) >= {"submitted", "forwarded", "resolved"} and "other" in CATEGORIES


def test_sniff_image_uses_bytes_not_names():
    assert sniff_image(b"\xff\xd8\xff\xe0" + b"0" * 20) == "jpg"
    assert sniff_image(b"\x89PNG\r\n\x1a\n" + b"0" * 20) == "png"
    assert sniff_image(b"RIFF\x00\x00\x00\x00WEBPVP8 ") == "webp"
    assert sniff_image(b"<svg onload=alert(1)>") is None             # SVG/HTML are rejected (script risk)
    assert sniff_image(b"GIF89a....") is None
    assert sniff_image(b"") is None
    assert sniff_image(b"MZ\x90\x00 pretend.jpg") is None            # an .exe renamed .jpg is still rejected


def test_like_pattern_escapes_wildcards():
    assert like_pattern("50%_off") == "%50\\%\\_off%"
    assert like_pattern("  a\\b ") == "%a\\\\b%"
    assert len(like_pattern("x" * 500)) == 102                       # capped at 100 chars + 2 wildcards


def test_help_content_is_consistent():
    ids = [a["id"] for a in ARTICLES]
    assert len(ids) == len(set(ids)), "duplicate article ids"
    cats = {c for c, _ in HELP_CATS}
    assert all(a["category"] in cats and a["href"].startswith("/") for a in ARTICLES)
    blob = " ".join(a["answer"].lower() for a in ARTICLES)
    # honesty guards: the help text must keep disclaiming integrations/payments that do not exist
    assert "no integration with municipal systems" in blob and "does not process payments" in blob


if __name__ == "__main__":
    for name, fn in list(globals().items()):
        if name.startswith("test_"):
            fn(); print("PASS", name)
