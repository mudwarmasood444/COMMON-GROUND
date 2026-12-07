# COMMONGROUND — Copyright (c) 2026 Shaik Mudwar Masood. All rights reserved.
"""Builds grounded replies from detected intent + facts fetched for the *current* user only."""
from dataclasses import dataclass, field

from .intents import Intent, detect, detect_language
from .knowledge import DEFAULT_LOCATION, ROUTES


@dataclass
class Reply:
    text: str
    language: str
    intent: str
    actions: list[dict] = field(default_factory=list)   # [{label, href, auto}]
    cards: list[dict] = field(default_factory=list)     # [{title, subtitle, href}]
    suggestions: list[str] = field(default_factory=list)


SUGGESTIONS = {
    "en": ["What is COMMONGROUND?", "How can I earn points?", "How many people have I helped?", "Who can help near me?"],
    "te": ["ఈ వెబ్‌సైట్ ఎందుకు ఉపయోగపడుతుంది?", "నేను ఎలా పాయింట్స్ సంపాదించగలను?", "నా వాలెట్‌లో ఎన్ని పాయింట్లు ఉన్నాయి?", "నా దగ్గరలో ఎవరు సహాయం చేయగలరు?"],
}


def _action(key: str, lang: str, auto: bool = False) -> dict:
    r = ROUTES[key]
    return {"label": r[lang], "href": r["href"], "auto": auto}


def respond(message: str, facts: dict, lang_hint: str | None = None) -> Reply:
    lang = detect_language(message)
    intent: Intent = detect(message)
    te = lang == "te"
    rep = Reply(text="", language=lang, intent=intent.name, suggestions=SUGGESTIONS[lang])

    match intent.name:
        case "greeting":
            first = (facts.get("name") or "").split(" ")[0]
            rep.text = (f"నమస్తే {first}! నేను LOLA AI. మీకు ఏ సహాయం చేయగలను?" if te
                        else f"Namaste {first}! I'm LOLA AI. How can I help you today?")

        case "navigate":
            key = intent.target or "home"
            label = ROUTES[key][lang]
            rep.text = f"{label} పేజీని తెరుస్తున్నాను." if te else f"Opening {label}."
            rep.actions = [_action(key, lang, auto=True)]

        case "stats":
            h, c = facts["members_helped"], facts["credits"]
            rep.text = (
                f"మీరు ఇప్పటివరకు {h} మంది సభ్యులకు సహాయం చేశారు. మీ వాలెట్‌లో {c} పాయింట్లు ఉన్నాయి. "
                f"ట్రస్ట్ స్కోర్ {facts['trust']}, రేటింగ్ {facts['rating']}/5, యాక్టివ్ రిక్వెస్ట్‌లు {facts['active_requests']}."
                if te else
                f"You have successfully helped {h} community member{'s' if h != 1 else ''} and hold {c} credits. "
                f"Trust score {facts['trust']}, rating {facts['rating']}/5, active requests {facts['active_requests']}."
            )
            rep.actions = [_action("wallet", lang), _action("impact", lang)]

        case "history":
            tx = facts.get("transactions", [])
            if not tx:
                rep.text = "మీకు ఇంకా లావాదేవీలు ఏమీ లేవు. సభ్యునికి సహాయం పూర్తయ్యాక ఇక్కడ కనిపిస్తాయి." if te else \
                    "You have no transactions yet. They appear here once a task you worked on is confirmed complete."
            else:
                rep.text = "మీ ఇటీవలి లావాదేవీలు:" if te else "Your recent transactions:"
                rep.cards = [{"title": t["label"], "subtitle": f"{t['amount']:+d} · {t['when']}", "href": "/wallet"} for t in tx]
            rep.actions = [_action("wallet", lang)]

        case "nearby":
            loc = facts["location_label"]
            items = facts.get("nearby", [])
            if items:
                rep.text = (f"{loc} ప్రాంతంలో {len(items)} సహాయ అభ్యర్థనలు కనిపించాయి." if te
                            else f"Found {len(items)} open help request{'s' if len(items) != 1 else ''} near {loc}.")
                rep.cards = [{"title": i["title"], "subtitle": f"{i['category']} · {i['distance_km']} km", "href": "/explore"} for i in items]
            else:
                rep.text = (f"{loc} దగ్గరలో ప్రస్తుతం ఓపెన్ అభ్యర్థనలు లేవు." if te
                            else f"There are no open help requests near {loc} right now.")
            if facts.get("location_is_default"):
                rep.text += (" (డిఫాల్ట్ లొకేషన్ ఉపయోగించాను; ప్రొఫైల్‌లో GPS సేవ్ చేస్తే ఖచ్చితంగా చూపిస్తాను.)" if te
                             else " (Using the default location; save GPS in your profile for precise results.)")
            rep.actions = [_action("explore", lang)]

        case "lolex_info":
            rep.text = ("LOLEX అనేది నెల్లూరు స్థానిక మార్కెట్‌ప్లేస్: ఎలక్ట్రానిక్స్, వాహనాలు, ఆస్తులు (అమ్మకం లేదా అద్దె). శోధన, ఫిల్టర్లు, సార్టింగ్ ఉపయోగించి "
                        "వెతకండి; లిస్టింగ్ నుండి అమ్మకందారునికి ఎంక్వైరీ పంపండి. చెల్లింపులు CommonGround ద్వారా జరగవు — కలిసినప్పుడు మీరే వస్తువును పరిశీలించండి." if te else
                        "LOLEX is Nellore's local marketplace for electronics, vehicles and properties (for sale or rent). Search and filter listings, "
                        "then send the seller an enquiry from the listing. CommonGround doesn't handle payments, so inspect items yourself before paying.")
            if facts.get("lolex"):
                f = facts["lolex"]
                rep.text += (f" మీకు {f['active']} యాక్టివ్ లిస్టింగ్‌లు, {f['new_enquiries']} కొత్త ఎంక్వైరీలు ఉన్నాయి." if te
                             else f" You have {f['active']} active listing{'s' if f['active'] != 1 else ''} and {f['new_enquiries']} new enquir{'ies' if f['new_enquiries'] != 1 else 'y'}.")
            rep.actions = [_action("lolex", lang), _action("lolex_sell", lang)]

        case "lolex_sell":
            rep.text = ("అమ్మడానికి: LOLEX → Sell తెరిచి, వర్గం (ఎలక్ట్రానిక్స్/వాహనాలు/ఆస్తులు) ఎంచుకుని, వివరాలు, ధర, గరిష్టంగా 8 ఫోటోలు జోడించండి. "
                        "తర్వాత సెల్లర్ డాష్‌బోర్డ్‌లో స్టేటస్ మార్చవచ్చు. నేను మీ తరఫున లిస్టింగ్ పోస్ట్ చేయలేను." if te else
                        "To sell: open LOLEX → Sell, pick a category (electronics, vehicles or properties), add details, a price and up to 8 photos. "
                        "Afterwards manage status and enquiries from the seller dashboard. I can't post a listing for you.")
            rep.actions = [_action("lolex_sell", lang), _action("lolex_seller", lang)]

        case "civic_report":
            rep.text = ("సమస్యను నివేదించడానికి: Nellore Civic → Report an issue తెరిచి, వర్గం, వివరణ, లొకేషన్ (GPS ఐచ్ఛికం), ఫోటోలు ఇవ్వండి. "
                        "మీకు NC-… రిఫరెన్స్ నంబర్ వస్తుంది. CommonGround మున్సిపల్ వ్యవస్థలకు అనుసంధానం కాలేదు; సిబ్బంది నమోదు చేస్తేనే 'Forwarded' అని కనిపిస్తుంది. "
                        "నేను మీ తరఫున ఫిర్యాదు చేయలేను." if te else
                        "To report a problem: open Nellore Civic → Report an issue, choose a category, describe it, add the location (GPS is optional) and photos. "
                        "You'll get a reference number like NC-2026-000123. CommonGround isn't connected to municipal systems — a complaint shows “Forwarded” only "
                        "when a staff member records it. I can't file a complaint for you.")
            rep.actions = [_action("civic_report", lang), _action("complaints", lang)]

        case "civic_track":
            items = facts.get("complaints", [])
            if not items:
                rep.text = ("మీరు ఇంకా ఫిర్యాదులు నమోదు చేయలేదు." if te else "You haven't filed any complaints yet.")
                rep.actions = [_action("civic_report", lang)]
            else:
                rep.text = ("మీ ఇటీవలి ఫిర్యాదులు మరియు ప్రస్తుత స్థితి:" if te else "Your recent complaints and their current status:")
                rep.cards = [{"title": f"{c['reference']} · {c['status_label']}", "subtitle": c["title"], "href": f"/civic/complaints/{c['id']}"} for c in items]
                rep.actions = [_action("complaints", lang)]

        case "civic_info":
            rep.text = ("Nellore Civic: నెల్లూరులో రోడ్లు, వీధి దీపాలు, చెత్త, డ్రైనేజీ వంటి సమస్యలను నివేదించి, స్థితిని ట్రాక్ చేయవచ్చు; ఇతరుల ఫిర్యాదులను మ్యాప్‌లో చూసి మద్దతు ఇవ్వవచ్చు. "
                        "ఇది అధికారిక మున్సిపల్ పోర్టల్ కాదు." if te else
                        "Nellore Civic lets you report road, street-light, garbage, drainage and similar issues, track their status, and support other residents' "
                        "complaints on the map. It is a community tool, not the official municipal portal.")
            rep.actions = [_action("civic", lang), _action("civic_report", lang), _action("civic_map", lang)]

        case "help_center":
            rep.text = "సాధారణ ప్రశ్నలకు సమాధానాలు హెల్ప్ సెంటర్‌లో ఉన్నాయి." if te else "Answers to common questions are in the Help Center."
            rep.actions = [_action("help", lang)]

        case "notifications":
            n = facts.get("unread_notifications", 0)
            rep.text = (f"మీకు {n} చదవని నోటిఫికేషన్లు ఉన్నాయి." if te else f"You have {n} unread notification{'s' if n != 1 else ''}.")
            rep.actions = [_action("notifications", lang)]

        case "earn_points":
            rep.text = ("ఇతర సభ్యుల రిక్వెస్ట్‌ను అంగీకరించి సహాయం చేయండి. రిక్వెస్ట్ చేసిన వ్యక్తి పని పూర్తైందని నిర్ధారించినప్పుడే "
                        "క్రెడిట్స్ మీ వాలెట్‌కు వస్తాయి (అంచనా గంటకు 10). బటన్ నొక్కితే పాయింట్లు రావు." if te else
                        "Accept another member's request and help them. Credits (10 per estimated hour) reach your wallet only after the "
                        "requester confirms the task is complete — clicking buttons alone never awards points.")
            rep.actions = [_action("explore", lang), _action("wallet", lang)]

        case "help_others":
            rep.text = ("ఎక్స్‌ప్లోర్ పేజీలో మీ దగ్గరలోని అభ్యర్థనలను చూసి, నచ్చినదాన్ని ఎంచుకుని 'Offer to help' నొక్కండి. "
                        "మ్యాచ్ అయ్యాక టాస్క్ రూమ్‌లో చాట్ చేసి పని పూర్తి చేయవచ్చు." if te else
                        "Open Explore, pick a nearby request and tap “Offer to help”. Once matched, coordinate in the Task Room and "
                        "finish the task.")
            rep.actions = [_action("explore", lang)]

        case "what_is":
            rep.text = ("COMMONGROUND అనేది మీ చుట్టుపక్కల వారితో నైపుణ్యాలు, సమయం పంచుకునే కమ్యూనిటీ సహాయ వేదిక. సహాయం అడగవచ్చు, "
                        "ఇవ్వవచ్చు, క్రెడిట్స్ సంపాదించవచ్చు, మీ ప్రభావాన్ని చూడవచ్చు." if te else
                        "COMMONGROUND is a community help exchange. Ask neighbours for help, offer your skills and time, earn credits "
                        "and see the real-world impact you create.")
            rep.actions = [_action("home", lang), _action("impact", lang)]

        case "create_account":
            rep.text = ("లాగిన్ పేజీలో 'Create an account' నొక్కి, ఖాతా, ప్రొఫైల్, లొకేషన్, అందుబాటు సమయం, రివ్యూ — ఈ 5 దశలు పూర్తి చేయండి." if te else
                        "On the login page choose “Create an account” and complete 5 steps: account, profile, location, availability, review.")

        case "update_profile":
            rep.text = ("ప్రొఫైల్ పేజీలో 'Edit profile' నొక్కి మీ పేరు, బయో, నైపుణ్యాలు, లొకేషన్, అందుబాటు సమయం మార్చుకోవచ్చు." if te else
                        "On the Profile page choose “Edit profile” to change your name, bio, skills, location and availability.")
            rep.actions = [_action("profile", lang)]

        case "create_request":
            rep.text = ("'Create Request' పేజీలో శీర్షిక, వివరణ, కేటగిరీ, లొకేషన్ ఇవ్వండి — సరైన సహాయకులను మేము సూచిస్తాము." if te else
                        "Use the Create Request page: add a title, description, category and location — we'll suggest the best helpers.")
            rep.actions = [_action("create", lang)]

        case "theme":
            rep.text = ("పై బార్‌లోని సూర్యుడు/చంద్రుడు బటన్‌తో లైట్ లేదా డార్క్ మోడ్ మార్చుకోవచ్చు. మీ ఎంపిక ఈ పరికరంలో గుర్తుంటుంది. నేను థీమ్‌ను స్వయంగా మార్చలేను." if te else
                        "Use the sun/moon button in the top bar to switch between light and dark mode; your choice is remembered on this device. "
                        "I can't change the theme for you.")

        case "thanks":
            rep.text = "మీకు స్వాగతం! ఇంకేమైనా కావాలంటే అడగండి." if te else "You're welcome! Ask me anything else."

        case _:
            rep.text = ("క్షమించండి, అది నాకు పూర్తిగా అర్థం కాలేదు. పేజీలు తెరవడం, మీ పాయింట్లు, దగ్గరలోని అభ్యర్థనలు, యాప్ ఎలా వాడాలి "
                        "వంటివి అడగవచ్చు." if te else
                        "Sorry, I didn't fully get that. I can open pages, show your points, find nearby requests or explain how the app works.")

    return rep


def default_location() -> dict:
    return DEFAULT_LOCATION
