# COMMONGROUND — Copyright (c) 2026 Shaik Mudwar Masood. All rights reserved.
from fastapi import APIRouter

from ..services.help_content import ARTICLES, CATEGORIES

router = APIRouter(prefix="/help", tags=["help"])


@router.get("")
def help_center():
    """Public (no sign-in needed) so people can read it before they have an account."""
    return {"categories": [{"id": i, "label": l} for i, l in CATEGORIES], "articles": ARTICLES}
