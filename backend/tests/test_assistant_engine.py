# COMMONGROUND — Copyright (c) 2026 Shaik Mudwar Masood. All rights reserved.
"""Run: cd backend && python -m pytest tests -q   (or: python tests/test_assistant_engine.py)"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

from app.services.assistant.engine import respond
from app.services.assistant.intents import detect, detect_language
from app.services.assistant.knowledge import ALLOWED_HREFS
from app.services.assistant.ratelimit import RateLimiter

FACTS = {"name": "Shaik Mudwar Masood", "credits": 500, "members_helped": 25, "trust": 96, "rating": 4.8,
         "active_requests": 3, "transactions": [{"label": "Helped: Python", "amount": 30, "when": "today"}],
         "nearby": [{"id": 1, "title": "Python help", "category": "Tech Help", "distance_km": 1.2}],
         "location_label": "Nellore", "location_is_default": True}

CASES = [
    # (message, expected intent, expected nav target)
    ("నా దగ్గరలో ఉన్న వాళ్ళు ఎవరు సహాయం చేయగలరు?", "nearby", None),
    ("అద్దెకు ఇల్లు ఎక్కడ దొరుకుతుంది?", "lolex_info", None),
    ("నా వాలెట్‌లో ఎన్ని పాయింట్లు ఉన్నాయి?", "stats", None),
    ("హోమ్ పేజీ ఓపెన్ చేయి.", "navigate", "home"),
    ("వాలెట్ చూపించు.", "navigate", "wallet"),
    ("ఇంపాక్ట్ పేజీకి వెళ్ళు.", "navigate", "impact"),
    ("అద్దె ఇళ్ళు చూపించు.", "lolex_info", None),
    ("నా ప్రొఫైల్ చూపించు.", "navigate", "profile"),
    ("డార్క్ మోడ్ ఆన్ చేయి.", "theme", None),
    ("లైట్ మోడ్ ఆన్ చేయి.", "theme", None),
    ("ఈ వెబ్‌సైట్ ఎందుకు ఉపయోగపడుతుంది?", "what_is", None),
    ("నేను ఎలా పాయింట్స్ సంపాదించగలను?", "earn_points", None),
    ("నెల్లూరులో అద్దెకు ఇల్లు కావాలి.", "lolex_info", None),
    ("LOLEX ఓపెన్ చేయి.", "navigate", "lolex"),
    ("నా ప్రొఫైల్ ఎలా మార్చుకోవాలి?", "update_profile", None),
    ("What is this website about?", "what_is", None),
    ("How can I create an account?", "create_account", None),
    ("How can I earn contribution points?", "earn_points", None),
    ("How can I help other community members?", "help_others", None),
    ("How can I check my wallet?", "navigate", "wallet"),
    ("What is LOLEX?", "lolex_info", None),
    ("How can I sell my bike?", "lolex_sell", None),
    ("open lolex", "navigate", "lolex"),
    ("How do I report a pothole?", "civic_report", None),
    ("There is garbage near my house", "civic_report", None),
    ("What is the status of my complaint?", "civic_track", None),
    ("Tell me about Nellore Civic", "civic_info", None),
    ("open help center", "navigate", "help"),
    ("Do I have notifications?", "notifications", None),
    ("నా ఫిర్యాదు స్థితి ఏమిటి?", "civic_track", None),
    ("How can I switch to dark mode?", "theme", None),
    ("How many people have I helped?", "stats", None),
    ("Show my contribution history", "history", None),
    ("open explore", "navigate", "explore"),
    ("Namaste", "greeting", None),
    ("hello", "greeting", None),
    ("thank you", "thanks", None),
    ("purple elephants sing", "unknown", None),
    # Teluglish (mixed)
    ("naku points enni unnayi", "stats", None),
    ("Wallet ఓపెన్ చేయి", "navigate", "wallet"),
]

def test_intents():
    bad = []
    for msg, intent, target in CASES:
        got = detect(msg)
        if got.name != intent or (target and got.target != target):
            bad.append((msg, intent, target, got))
    assert not bad, "\n".join(map(str, bad))

def test_language_and_grounding():
    assert detect_language("నా వాలెట్‌లో ఎన్ని పాయింట్లు") == "te"
    assert detect_language("how many points") == "en"
    r = respond("How many people have I helped?", FACTS)
    assert "25" in r.text and "500" in r.text and r.language == "en"
    r = respond("నా వాలెట్‌లో ఎన్ని పాయింట్లు ఉన్నాయి?", FACTS)
    assert "25" in r.text and "500" in r.text and r.language == "te"

def test_actions_are_whitelisted_and_nav_is_auto():
    for msg, *_ in CASES:
        r = respond(msg, FACTS)
        assert all(a["href"] in ALLOWED_HREFS for a in r.actions), msg
    r = respond("వాలెట్ చూపించు.", FACTS)
    assert r.actions[0]["href"] == "/wallet" and r.actions[0]["auto"] is True
    assert respond("How many people have I helped?", FACTS).actions[0]["auto"] is False

def test_no_false_claims():
    """LOLA must never claim it performed an action, and must keep the civic 'no integration' honesty."""
    r = respond("How do I report a pothole?", FACTS)
    assert "isn't connected" in r.text or "not connected" in r.text.lower()
    assert "can't file" in r.text
    assert "can't post" in respond("How can I sell my bike?", FACTS).text
    assert "can't change the theme" in respond("light mode", FACTS).text
    # No invented status: with no complaints, it says so instead of making one up.
    empty = dict(FACTS, complaints=[])
    assert "haven't filed" in respond("track my complaint", empty).text
    real = dict(FACTS, complaints=[{"id": 7, "reference": "NC-2026-000007", "title": "Pothole", "status_label": "Under review"}])
    cards = respond("track my complaint", real).cards
    assert cards and "NC-2026-000007" in cards[0]["title"] and "Under review" in cards[0]["title"]

def test_empty_state_and_nearby_cards():
    empty = dict(FACTS, transactions=[], nearby=[])
    assert respond("Show my transaction history", empty).cards == []
    assert respond("who can help near me", FACTS).cards[0]["title"] == "Python help"
    assert "no open help requests" in respond("who can help near me", empty).text

def test_rate_limiter():
    rl = RateLimiter(limit=3, window_s=60)
    assert [rl.allow(1, now=t) for t in (0, 1, 2, 3)] == [True, True, True, False]
    assert rl.allow(2, now=3) is True          # other user unaffected
    assert rl.allow(1, now=61) is True         # window slides

if __name__ == "__main__":
    for name, fn in list(globals().items()):
        if name.startswith("test_"):
            fn(); print("PASS", name)
