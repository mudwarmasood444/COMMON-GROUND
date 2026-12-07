# COMMONGROUND — Copyright (c) 2026 Shaik Mudwar Masood. All rights reserved.
"""Audit trail + notification helpers. Both only ADD rows to the caller's session; the caller commits, so the
log entry and the change it describes succeed or fail together."""
from sqlalchemy.orm import Session

from ..models import AuditLog, Notification, User


def audit(db: Session, actor: User | None, action: str, target_type: str = "", target_id: object = "", **detail) -> None:
    db.add(AuditLog(
        actor_id=actor.id if actor else None,
        actor_label=f"{actor.name} <{actor.email}>" if actor else "system",
        action=action, target_type=target_type, target_id=str(target_id), detail=detail,
    ))


def notify(db: Session, user_id: int, kind: str, title: str, body: str = "", href: str = "") -> None:
    db.add(Notification(user_id=user_id, kind=kind, title=title[:200], body=body[:500], href=href[:200]))
