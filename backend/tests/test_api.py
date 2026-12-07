# COMMONGROUND — Copyright (c) 2026 Shaik Mudwar Masood. All rights reserved.
"""End-to-end API tests on a throw-away SQLite file. Requires: pip install -r requirements.txt
Run: cd backend && python -m pytest tests -q
They also exercise the Alembic migrations (AUTO_MIGRATE runs `upgrade head` on start-up).
Skipped automatically when FastAPI / SQLAlchemy / httpx are not installed.
"""
import os, tempfile

import pytest

pytest.importorskip("fastapi")
pytest.importorskip("sqlalchemy")
pytest.importorskip("httpx")
pytest.importorskip("alembic")

_tmp = tempfile.mkdtemp(prefix="cg-test-")
os.environ.update(
    APP_ENV="development", DATABASE_URL=f"sqlite:///{_tmp}/test.db", JWT_SECRET="test-secret-test-secret-test-secret-123456",
    UPLOAD_DIR=f"{_tmp}/uploads", AUTO_MIGRATE="true", CORS_ORIGINS="http://localhost:3000",
)

from fastapi.testclient import TestClient  # noqa: E402

from app.database import SessionLocal  # noqa: E402
from app.main import app  # noqa: E402
from app.models import User  # noqa: E402

API = "/api/v1"
PNG = b"\x89PNG\r\n\x1a\n" + b"\x00" * 64


@pytest.fixture(scope="module")
def client():
    with TestClient(app) as c:  # runs the lifespan → Alembic upgrade
        yield c


def signup(client, name, email, lat=14.4426, lng=79.9865):
    r = client.post(f"{API}/auth/register", json={"name": name, "email": email, "password": "correct-horse-battery", "latitude": lat, "longitude": lng, "skills": ["Python"]})
    assert r.status_code == 201, r.text
    return {"Authorization": f"Bearer {r.json()['access_token']}"}


def me(client, h):
    return client.get(f"{API}/auth/me", headers=h).json()


def make_admin(email):
    with SessionLocal() as db:
        u = db.query(User).filter_by(email=email).one()
        u.role = "admin"
        db.commit()


@pytest.fixture(scope="module")
def people(client):
    return {"alice": signup(client, "Alice", "alice@example.com"), "bob": signup(client, "Bob", "bob@example.com"),
            "root": signup(client, "Root", "root@example.com")}


def test_health_and_migrations_applied(client):
    assert client.get("/health").json()["status"] == "ok"
    with SessionLocal() as db:
        assert db.execute(__import__("sqlalchemy").text("select version_num from alembic_version")).scalar() == "0002_modules"


def test_role_cannot_be_self_assigned(client, people):
    r = client.post(f"{API}/auth/register", json={"name": "Mallory", "email": "m@example.com", "password": "correct-horse-battery", "role": "admin"})
    assert r.status_code == 201
    h = {"Authorization": f"Bearer {r.json()['access_token']}"}
    assert me(client, h)["role"] == "user"
    assert client.put(f"{API}/auth/me", headers=h, json={"role": "admin"}).status_code in (200, 422)
    assert me(client, h)["role"] == "user"
    assert client.get(f"{API}/admin/overview", headers=h).status_code == 403
    assert client.get(f"{API}/admin/users", headers=h).status_code == 403
    assert client.get(f"{API}/admin/audit-logs", headers=h).status_code == 403
    assert client.get(f"{API}/admin/overview").status_code == 401


def test_listing_ownership_and_photos(client, people):
    a, b = people["alice"], people["bob"]
    body = {"category": "electronics", "sub_type": "laptop", "title": "Test laptop", "price": 15000, "condition": "used"}
    lid = client.post(f"{API}/lolex/listings", headers=a, json=body).json()["id"]
    # bob cannot edit, delete, change status, or upload photos to alice's listing
    assert client.put(f"{API}/lolex/listings/{lid}", headers=b, json=body).status_code == 404
    assert client.delete(f"{API}/lolex/listings/{lid}", headers=b).status_code == 404
    assert client.patch(f"{API}/lolex/listings/{lid}/status", headers=b, json={"status": "sold"}).status_code == 404
    assert client.post(f"{API}/lolex/listings/{lid}/images", headers=b, files={"file": ("x.png", PNG, "image/png")}).status_code == 404
    # alice can; a fake image is refused by content, an SVG by type
    assert client.post(f"{API}/lolex/listings/{lid}/images", headers=a, files={"file": ("x.jpg", b"not an image", "image/jpeg")}).status_code == 415
    assert client.post(f"{API}/lolex/listings/{lid}/images", headers=a, files={"file": ("x.svg", b"<svg/>", "image/svg+xml")}).status_code == 415
    assert client.post(f"{API}/lolex/listings/{lid}/images", headers=a, files={"file": ("../../evil.png", PNG, "image/png")}).status_code == 201
    # search + filter + sort
    page = client.get(f"{API}/lolex/listings", headers=b, params={"q": "laptop", "category": "electronics", "max_price": 20000, "sort": "price_asc"}).json()
    assert page["total"] >= 1 and page["items"][0]["images"][0]["url"].startswith("/uploads/listings/")
    # enquiry, reply, notification
    assert client.post(f"{API}/lolex/listings/{lid}/enquiries", headers=a, json={"message": "my own item"}).status_code == 400
    eid = client.post(f"{API}/lolex/listings/{lid}/enquiries", headers=b, json={"message": "Is this available?"}).json()["id"]
    assert client.post(f"{API}/lolex/enquiries/{eid}/reply", headers=b, json={"reply": "hi"}).status_code == 404
    assert client.post(f"{API}/lolex/enquiries/{eid}/reply", headers=a, json={"reply": "Yes, available"}).status_code == 200
    assert any(n["kind"] == "lolex_reply" for n in client.get(f"{API}/notifications", headers=b).json())
    # wishlist
    assert client.post(f"{API}/lolex/listings/{lid}/wishlist", headers=b).status_code == 204
    assert [x["id"] for x in client.get(f"{API}/lolex/wishlist", headers=b).json()] == [lid]
    # hidden listings disappear for others
    client.patch(f"{API}/lolex/listings/{lid}/status", headers=a, json={"status": "hidden"})
    assert client.get(f"{API}/lolex/listings/{lid}", headers=b).status_code == 404
    assert client.delete(f"{API}/lolex/listings/{lid}", headers=a).status_code == 204


def test_civic_flow_and_privacy(client, people):
    a, b, root = people["alice"], people["bob"], people["root"]
    make_admin("root@example.com")
    body = {"category": "roads", "title": "Pothole near bus stand", "description": "Large pothole on the main road", "address_text": "Main road, Nellore",
            "landmark": "behind my house", "latitude": 14.442612, "longitude": 79.986512, "gps_used": True}
    c = client.post(f"{API}/civic/complaints", headers=a, json=body).json()
    assert c["reference"].startswith("NC-") and c["status"] == "submitted" and c["history"][0]["status"] == "submitted"
    # outside the service area is refused
    assert client.post(f"{API}/civic/complaints", headers=a, json={**body, "latitude": 28.6, "longitude": 77.2}).status_code == 422
    # another resident sees a PUBLIC view: no address, landmark, exact coordinates or reporter identity
    pub = client.get(f"{API}/civic/complaints/{c['id']}", headers=b).json()
    assert pub["address_text"] == "" and pub["landmark"] == "" and pub["latitude"] == 14.443 and "reporter" not in str(pub).lower()
    # duplicate suggestion for a similar report nearby
    dups = client.get(f"{API}/civic/duplicates", headers=b, params={"category": "roads", "title": "Pothole bus stand", "lat": 14.4427, "lng": 79.9866}).json()
    assert [d["id"] for d in dups] == [c["id"]]
    # support: not your own, idempotent
    assert client.post(f"{API}/civic/complaints/{c['id']}/support", headers=a).status_code == 400
    assert client.post(f"{API}/civic/complaints/{c['id']}/support", headers=b).status_code == 204
    assert client.post(f"{API}/civic/complaints/{c['id']}/support", headers=b).status_code == 204
    assert client.get(f"{API}/civic/complaints/{c['id']}", headers=b).json()["support_count"] == 1
    # ordinary users can NEVER change official status
    for h in (a, b):
        assert client.patch(f"{API}/admin/complaints/{c['id']}/status", headers=h, json={"status": "resolved", "note": "done done done done"}).status_code == 403
    # staff can; "forwarded" requires an explanatory note; history + notification are recorded
    assert client.patch(f"{API}/admin/complaints/{c['id']}/status", headers=root, json={"status": "forwarded", "note": ""}).status_code == 422
    assert client.patch(f"{API}/admin/complaints/{c['id']}/status", headers=root, json={"status": "forwarded", "note": "Emailed to the roads dept on 6 Dec"}).status_code == 200
    det = client.get(f"{API}/civic/complaints/{c['id']}", headers=a).json()
    assert det["status"] == "forwarded" and det["history"][-1]["by_staff"] is True and det["address_text"] == "Main road, Nellore"
    assert any(n["kind"] == "civic_status" for n in client.get(f"{API}/notifications", headers=a).json())
    assert any(l["action"] == "complaint.status" for l in client.get(f"{API}/admin/audit-logs", headers=root).json())
    # the contact directory starts empty and requires an official source
    assert client.get(f"{API}/civic/contacts", headers=a).json() == []
    assert client.post(f"{API}/admin/contacts", headers=root, json={"department": "Roads", "phone": "000"}).status_code == 422


def test_admin_user_management_guards(client, people):
    root = people["root"]
    uid_root = me(client, root)["id"]
    assert client.patch(f"{API}/admin/users/{uid_root}", headers=root, json={"role": "user"}).status_code == 400      # not yourself
    assert client.patch(f"{API}/admin/users/{uid_root}", headers=root, json={"is_active": False}).status_code == 400
    uid_bob = me(client, people["bob"])["id"]
    assert client.patch(f"{API}/admin/users/{uid_bob}", headers=root, json={"is_active": False}).status_code == 200
    assert client.get(f"{API}/auth/me", headers=people["bob"]).status_code == 403                                      # token dies immediately
    client.patch(f"{API}/admin/users/{uid_bob}", headers=root, json={"is_active": True})


def test_complete_pays_exactly_once(client, people):
    a, b = people["alice"], people["bob"]
    rid = client.post(f"{API}/requests", headers=a, json={"title": "Help with Python", "latitude": 14.4426, "longitude": 79.9865, "estimated_hours": 2}).json()["id"]
    bob_id, alice_before, bob_before = me(client, b)["id"], me(client, a)["credits"], me(client, b)["credits"]
    assert client.post(f"{API}/requests/{rid}/accept/{bob_id}", headers=a).status_code == 200
    assert client.post(f"{API}/requests/{rid}/accept/{bob_id}", headers=a).status_code == 409                          # already accepted
    assert client.post(f"{API}/requests/{rid}/complete", headers=a).status_code == 200
    assert client.post(f"{API}/requests/{rid}/complete", headers=a).status_code == 409                          # double-click / retry
    assert me(client, a)["credits"] == alice_before - 20 and me(client, b)["credits"] == bob_before + 20
    assert client.post(f"{API}/requests/{rid}/complete", headers=b).status_code == 404                          # helper cannot pay themselves


def test_search_notifications_help(client, people):
    a = people["alice"]
    assert client.get(f"{API}/search", headers=a, params={"q": "pothole"}).json()["complaints"]
    assert client.get(f"{API}/search", params={"q": "pothole"}).status_code == 401
    assert client.get(f"{API}/search", headers=a, params={"q": "100%"}).status_code == 200                              # wildcard-safe
    assert client.get(f"{API}/help").json()["articles"]
    n = client.get(f"{API}/notifications/unread-count", headers=a).json()["count"]
    assert n >= 1
    client.post(f"{API}/notifications/read-all", headers=a)
    assert client.get(f"{API}/notifications/unread-count", headers=a).json()["count"] == 0
    # one user cannot read another's notification
    first = client.get(f"{API}/notifications", headers=a).json()[0]["id"]
    assert client.post(f"{API}/notifications/{first}/read", headers=people["bob"]).status_code == 404
