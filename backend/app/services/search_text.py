# COMMONGROUND — Copyright (c) 2026 Shaik Mudwar Masood. All rights reserved.
def like_pattern(q: str) -> str:
    """Escape LIKE wildcards so user input is matched literally (use with .ilike(p, escape='\\'))."""
    q = q.strip()[:100]
    return "%" + q.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_") + "%"
