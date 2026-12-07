# COMMONGROUND — Copyright (c) 2026 Shaik Mudwar Masood. All rights reserved.
"""Operator commands (run from the backend folder):

    python -m app.cli migrate
    python -m app.cli create-admin --email you@example.com [--name "Your Name"]   (password is prompted, never a CLI argument)
    python -m app.cli seed-demo-lolex                                              (optional, clearly-labelled demo listings)

Why a CLI: administrator accounts must never be creatable through the public API or the website.
"""
import argparse
import getpass
import secrets
import sys

from sqlalchemy import select


def cmd_migrate(_: argparse.Namespace) -> int:
    from .migrate import upgrade_to_head
    upgrade_to_head()
    print("Database is up to date.")
    return 0


def cmd_create_admin(a: argparse.Namespace) -> int:
    from .database import SessionLocal
    from .models import User
    from .security import hash_password
    from .services.audit import audit

    email = a.email.strip().lower()
    with SessionLocal() as db:
        user = db.scalar(select(User).where(User.email == email))
        if user:
            if user.role == "admin":
                print(f"{email} is already an administrator.")
                return 0
            if input(f"{email} exists as '{user.role}'. Promote to admin? [y/N] ").strip().lower() != "y":
                return 1
            user.role, user.is_active = "admin", True
        else:
            pw = getpass.getpass("New admin password (min 12 chars): ")
            if len(pw) < 12:
                print("Password too short.", file=sys.stderr)
                return 1
            if pw != getpass.getpass("Repeat password: "):
                print("Passwords do not match.", file=sys.stderr)
                return 1
            user = User(name=a.name or "Administrator", email=email, password_hash=hash_password(pw), role="admin", verification_status="id_verified")
            db.add(user)
            db.flush()
        audit(db, None, "admin.provisioned", "user", user.id, email=email, via="cli")
        db.commit()
    print(f"Administrator ready: {email}")
    return 0


DEMO = [
    ("electronics", "laptop", "DEMO — Used laptop, 8 GB RAM", 18500, "used", "Demo Brand", None, None),
    ("electronics", "phone", "DEMO — Smartphone in good condition", 9000, "like_new", "Demo Brand", None, None),
    ("vehicles", "bike", "DEMO — Commuter motorcycle, 2019", 42000, "used", "Demo Motors", 2019, None),
    ("vehicles", "scooter", "DEMO — Scooter, single owner", 38000, "used", "Demo Motors", 2020, None),
    ("properties", "house", "DEMO — 2 BHK house for rent", 9500, "n/a", "", None, 2),
    ("properties", "apartment", "DEMO — 3 BHK apartment for sale", 3800000, "n/a", "", None, 3),
]


def cmd_seed_demo(_: argparse.Namespace) -> int:
    from .database import SessionLocal
    from .models import Listing, User
    from .security import hash_password

    with SessionLocal() as db:
        seller = db.scalar(select(User).where(User.email == "demo-seller@commonground.invalid"))
        if not seller:
            # Unusable random password: nobody can sign in as this account. The reserved .invalid TLD cannot receive mail.
            seller = User(name="Demo Seller (sample data)", email="demo-seller@commonground.invalid",
                          password_hash=hash_password(secrets.token_urlsafe(32)), area="Nellore", latitude=14.4426, longitude=79.9865)
            db.add(seller)
            db.flush()
        if db.scalar(select(Listing.id).where(Listing.seller_id == seller.id)):
            print("Demo listings already exist.")
            return 0
        for cat, sub, title, price, cond, brand, year, beds in DEMO:
            db.add(Listing(
                seller_id=seller.id, category=cat, sub_type=sub, title=title, price=price, condition=cond, brand=brand, year=year,
                bedrooms=beds, offer_type="rent" if "rent" in title else "sale", location_text="Nellore (sample)", is_demo=True,
                description="Sample listing created by `python -m app.cli seed-demo-lolex` so you can try the marketplace. Not a real offer.",
            ))
        db.commit()
    print(f"Created {len(DEMO)} demo listings (flagged is_demo, shown with a Demo badge).")
    return 0


def main() -> int:
    p = argparse.ArgumentParser(prog="python -m app.cli")
    sub = p.add_subparsers(dest="cmd", required=True)
    sub.add_parser("migrate").set_defaults(fn=cmd_migrate)
    ca = sub.add_parser("create-admin")
    ca.add_argument("--email", required=True)
    ca.add_argument("--name", default="")
    ca.set_defaults(fn=cmd_create_admin)
    sub.add_parser("seed-demo-lolex").set_defaults(fn=cmd_seed_demo)
    args = p.parse_args()
    return args.fn(args)


if __name__ == "__main__":
    raise SystemExit(main())
