# COMMONGROUND — Copyright (c) 2026 Shaik Mudwar Masood. All rights reserved.
"""Deterministic intent detection for Telugu, English and Teluglish.

Why rules instead of letting an LLM pick actions: voice commands must be restricted to an
approved action set (navigation / read-only lookups). The model may *phrase* answers but never
decides what the app does.
"""
import re
import unicodedata
from dataclasses import dataclass

_ZERO_WIDTH = dict.fromkeys(map(ord, "​‌‍⁠﻿"), None)


def normalize(text: str) -> str:
    """NFC + strip zero-width joiners (very common in Telugu: వాలెట్‌లో) + lowercase."""
    return unicodedata.normalize("NFC", text).translate(_ZERO_WIDTH).lower().strip()


def has_telugu(text: str) -> bool:
    return re.search(r"[ఀ-౿]", text) is not None


# Romanised Telugu markers ("Teluglish typed in Latin letters") → reply in Telugu.
_ROMAN_TELUGU = {"ela", "nenu", "naku", "kavali", "unnayi", "cheyyi", "chupinchu", "ekkada", "enni", "cheppu", "adde", "illu", "sahayam"}


def detect_language(text: str) -> str:
    if has_telugu(text):
        return "te"
    words = set(re.findall(r"[a-z]+", text.lower()))
    return "te" if words & _ROMAN_TELUGU else "en"


def _k(*words: str) -> list[str]:
    return [normalize(w) for w in words]


def _hit(text: str, keywords: list[str]) -> bool:
    for kw in keywords:
        if kw.isascii():
            # prefix match on a word start: "bike" matches "bikes", "point" matches "points"
            if re.search(r"(?<![a-z0-9])" + re.escape(kw), text):
                return True
        elif kw in text:  # Telugu is agglutinative → substring match
            return True
    return False


@dataclass(frozen=True)
class Intent:
    name: str
    target: str | None = None  # route key for "navigate"


GREETINGS = set(_k("hi", "hello", "hey", "namaste", "namaskaram", "నమస్తే", "నమస్కారం", "హలో", "హాయ్"))

KW = {
    "earn": _k("earn", "get points", "gain points", "సంపాదించ", "ఎలా పాయింట్", "పాయింట్స్ ఎలా"),
    "update_profile": _k("update", "change", "edit", "మార్చ", "అప్డేట్", "ఎడిట్"),
    "profile": _k("profile", "ప్రొఫైల్"),
    "create_account": _k("create an account", "create account", "sign up", "signup", "register", "ఖాతా", "సైన్ అప్", "రిజిస్టర్"),
    "theme": _k("dark mode", "light mode", "theme", "డార్క్", "లైట్ మోడ్"),
    "lolex_sell": _k("sell my", "how can i sell", "how do i sell", "post a listing", "create a listing", "list my", "అమ్మాలి", "అమ్మడం ఎలా"),
    "lolex": _k("lolex", "marketplace", "rent", "rental", "sell", "buy", "bike", "scooter", "car", "laptop", "phone for sale",
                "property", "house", "flat", "apartment", "అద్దె", "ఇల్లు", "ఇళ్ళు", "ఇళ్లు", "అమ్మ", "కొన", "బైక్", "adde", "illu"),
    "civic_track": _k("my complaint", "complaint status", "track complaint", "track my complaint", "complaint number",
                      "reference number", "నా ఫిర్యాదు", "ఫిర్యాదు స్థితి"),
    "civic_report": _k("report", "pothole", "garbage", "street light", "streetlight", "drain", "sewage", "complaint",
                       "ఫిర్యాదు", "గుంత", "చెత్త", "వీధి దీప", "డ్రైనేజ"),
    "civic_info": _k("civic", "municipal", "corporation", "మున్సిపల్", "కార్పొరేషన్", "సివిక్"),
    "help_center": _k("help center", "help centre", "faq", "హెల్ప్ సెంటర్"),
    "notifications": _k("notification", "alerts", "నోటిఫికేషన్"),
    "open_verb": _k("open", "go to", "take me", "navigate", "ఓపెన్", "తెరువు", "వెళ్ళు", "వెళ్లు", "చూపించు"),
    "history": _k("history", "transaction", "చరిత్ర", "లావాదేవీ"),
    "stats": _k("points", "point", "contribution", "how many people", "helped", "balance", "credits", "my stats",
                "పాయింట్", "క్రెడిట్", "ఎంత మందికి", "ఎంతమందికి", "సహాయం చేశాను", "enni"),
    "nearby": _k("nearby", "near me", "close to me", "who can help", "దగ్గరలో", "సమీపంలో", "ఎవరు సహాయం"),
    "help_others": _k("help other", "help members", "help community", "how can i help", "ఇతరులకు సహాయం", "ఎలా సహాయం చేయ"),
    "what_is": _k("what is this", "what is commonground", "about this", "about the website", "purpose", "what does this",
                  "ఎందుకు ఉపయోగ", "ఈ వెబ్సైట్", "ఈ యాప్"),
    "create_request": _k("ask for help", "request help", "post a request", "need help", "సహాయం కావాలి", "సహాయం అడగ"),
    "thanks": _k("thank", "thanks", "ధన్యవాదాలు", "థాంక్స్"),
}

NAV_TARGETS: dict[str, list[str]] = {
    "home": _k("home", "dashboard", "హోమ్", "డాష్బోర్డ్"),
    "wallet": _k("wallet", "వాలెట్"),
    "impact": _k("impact", "ఇంపాక్ట్", "ప్రభావం"),
    "profile": _k("profile", "ప్రొఫైల్"),
    "explore": _k("explore", "map", "ఎక్స్ప్లోర్", "మ్యాప్"),
    "create": _k("create request", "new request", "రిక్వెస్ట్", "అభ్యర్థన"),
    "ripple": _k("ripple", "రిపుల్"),
    "matches": _k("matches", "match results", "మ్యాచ్"),
}
# Extra destinations reachable by an explicit "open …" command (checked before the info intents above).
NAV_EXPLICIT: dict[str, list[str]] = {
    "lolex": _k("lolex", "marketplace", "లోలెక్స్", "ల్యోలెక్స్"),
    "complaints": _k("my complaints", "complaints page", "నా ఫిర్యాదులు"),
    "civic_map": _k("issue map", "civic map", "సమస్యల మ్యాప్"),
    "civic": _k("nellore civic", "civic portal", "civic", "సివిక్"),
    "help": _k("help center", "help centre", "faq", "హెల్ప్ సెంటర్"),
    "notifications": _k("notifications", "notification center", "నోటిఫికేషన్లు"),
}


def detect(message: str) -> Intent:
    t = normalize(message)
    words = re.findall(r"[\wఀ-౿]+", t)

    if words and len(words) <= 3 and all(w in GREETINGS for w in words):
        return Intent("greeting")
    if _hit(t, KW["earn"]):
        return Intent("earn_points")
    if _hit(t, KW["profile"]) and _hit(t, KW["update_profile"]):
        return Intent("update_profile")
    if _hit(t, KW["create_account"]):
        return Intent("create_account")
    if _hit(t, KW["theme"]):
        return Intent("theme")
    if _hit(t, KW["open_verb"]):
        for target, kws in NAV_EXPLICIT.items():
            if _hit(t, kws):
                return Intent("navigate", target)
    if _hit(t, KW["civic_track"]):
        return Intent("civic_track")
    if _hit(t, KW["civic_report"]):
        return Intent("civic_report")
    if _hit(t, KW["civic_info"]):
        return Intent("civic_info")
    if _hit(t, KW["notifications"]):
        return Intent("notifications")
    if _hit(t, KW["help_center"]):
        return Intent("help_center")
    if _hit(t, KW["lolex_sell"]):
        return Intent("lolex_sell")
    if _hit(t, KW["lolex"]):
        return Intent("lolex_info")
    if _hit(t, KW["history"]):
        return Intent("history")
    if _hit(t, KW["stats"]):
        return Intent("stats")
    if _hit(t, KW["nearby"]):
        return Intent("nearby")
    if _hit(t, KW["help_others"]):
        return Intent("help_others")
    if _hit(t, KW["what_is"]):
        return Intent("what_is")
    if _hit(t, KW["create_request"]) and not _hit(t, NAV_TARGETS["create"]):
        return Intent("create_request")
    for target, kws in NAV_TARGETS.items():
        if _hit(t, kws):
            return Intent("navigate", target)
    if _hit(t, KW["thanks"]):
        return Intent("thanks")
    return Intent("unknown")
