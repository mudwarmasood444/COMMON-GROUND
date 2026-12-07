# COMMONGROUND — Copyright (c) 2026 Shaik Mudwar Masood. All rights reserved.
"""Website knowledge base for LOLA AI.

Single source of truth for routes and product facts. The same text is (a) used by the
rule engine for deterministic answers and (b) injected into the LLM system prompt so
the model never has to guess what the app can do.
Keep this in sync when pages are added.
"""

# Only these destinations can ever be returned as navigation actions.
ROUTES: dict[str, dict[str, str]] = {
    "home":          {"href": "/dashboard",          "en": "Home",              "te": "హోమ్"},
    "explore":       {"href": "/explore",            "en": "Explore",           "te": "ఎక్స్‌ప్లోర్"},
    "create":        {"href": "/create",             "en": "Create Request",    "te": "రిక్వెస్ట్ సృష్టించు"},
    "wallet":        {"href": "/wallet",             "en": "Wallet",            "te": "వాలెట్"},
    "impact":        {"href": "/impact",             "en": "Impact",            "te": "ఇంపాక్ట్"},
    "profile":       {"href": "/profile",            "en": "Profile",           "te": "ప్రొఫైల్"},
    "ripple":        {"href": "/ripple",             "en": "Ripple Effect",     "te": "రిపుల్ ఎఫెక్ట్"},
    "matches":       {"href": "/matches",            "en": "Matches",           "te": "మ్యాచ్‌లు"},
    "lolex":         {"href": "/lolex",              "en": "LOLEX Marketplace", "te": "LOLEX మార్కెట్‌ప్లేస్"},
    "lolex_sell":    {"href": "/lolex/sell",         "en": "Sell on LOLEX",     "te": "LOLEXలో అమ్మండి"},
    "lolex_seller":  {"href": "/lolex/seller",       "en": "Seller dashboard",  "te": "సెల్లర్ డాష్‌బోర్డ్"},
    "civic":         {"href": "/civic",              "en": "Nellore Civic",     "te": "నెల్లూరు సివిక్"},
    "civic_report":  {"href": "/civic/report",       "en": "Report an issue",   "te": "సమస్యను నివేదించండి"},
    "complaints":    {"href": "/civic/my-complaints", "en": "My complaints",    "te": "నా ఫిర్యాదులు"},
    "civic_map":     {"href": "/civic/map",          "en": "Issue map",         "te": "సమస్యల మ్యాప్"},
    "civic_contacts": {"href": "/civic/contacts",    "en": "Municipal contacts", "te": "మున్సిపల్ కాంటాక్ట్స్"},
    "help":          {"href": "/help",               "en": "Help Center",       "te": "హెల్ప్ సెంటర్"},
    "notifications": {"href": "/notifications",      "en": "Notifications",     "te": "నోటిఫికేషన్లు"},
}

ALLOWED_HREFS = {r["href"] for r in ROUTES.values()}

# Default location when the user has not saved GPS coordinates.
DEFAULT_LOCATION = {"label": "Nellore, Andhra Pradesh", "lat": 14.4426, "lng": 79.9865}

SYSTEM_KB = """\
COMMONGROUND is a community platform for Nellore: people ask for and offer help and earn community credits;
LOLEX is a local marketplace; Nellore Civic lets residents report civic issues and track them.

PAGES (these exist):
- Home (/dashboard), Explore (/explore), Create Request (/create), Matches (/matches), Task Room (/tasks/<id>),
  Wallet (/wallet), Impact (/impact), Ripple Effect (/ripple), Profile (/profile, editable).
- LOLEX (/lolex): browse, search, filter and sort Electronics, Vehicles and Properties (sale or rent). Sell at /lolex/sell,
  seller dashboard at /lolex/seller (listings, status, enquiries). Buyers send an in-app enquiry; the seller replies in-app.
  CommonGround does not process payments, escrow or verify items. Never promise a sale, price or availability.
- Nellore Civic (/civic): report an issue (/civic/report) with category, description, location (GPS optional) and photos;
  you get a reference number like NC-2026-000123. Track at /civic/my-complaints. Public issue map at /civic/map.
  Verified municipal contacts at /civic/contacts (may be empty). Other residents can "support" an existing complaint.
- Help Center (/help), Notifications (/notifications), global search (top bar).

CIVIC TRUTH RULES: CommonGround is NOT integrated with any municipal system. A complaint is "Forwarded" only when a staff member
recorded that they forwarded it. Never say an issue was sent to the corporation, will be fixed, or give a phone number unless it
appears in the facts you were given.

ACCOUNTS: sign up from the login page ("Create an account", 5 steps). A demo login exists for exploring the UI.
CREDITS: credits move from the requester to the helper only when the requester confirms completion (10 per estimated hour).
New members get 20 welcome credits. Clicking buttons alone never awards points.
THEME: light and dark modes exist; toggle with the sun/moon button in the top bar (remembered on the device).
LOLA cannot post listings, file complaints, send messages or change anything; it can answer and open pages.
Default location is Nellore, Andhra Pradesh.
"""
