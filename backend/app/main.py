"""
COMMONGROUND — The Community Help Exchange (API)
Copyright (c) 2026 Shaik Mudwar Masood. All rights reserved.
Contact: mudwarmasood20@gmail.com
"""
import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from .config import settings
from .routers import admin, assistant, auth, civic, help as help_router, marketplace, notifications, requests, search, wallet
from .services.uploads import upload_root

log = logging.getLogger("commonground")

settings.assert_safe()  # production refuses to boot with a default/short JWT secret
if not settings.is_production and settings.jwt_secret in ("dev-only-secret-change-me", "change-me-to-a-long-random-string"):
    log.warning("JWT_SECRET is still the default placeholder. Fine for local development; the API will refuse to start with it when APP_ENV=production.")


@asynccontextmanager
async def lifespan(_: FastAPI):
    # Schema is managed by Alembic (additive migrations only). Replaces the old Base.metadata.create_all.
    if settings.auto_migrate:
        from .migrate import upgrade_to_head
        upgrade_to_head()
    yield


app = FastAPI(
    title="COMMONGROUND API", version="2.0.0", lifespan=lifespan,
    contact={"name": "Shaik Mudwar Masood", "email": "mudwarmasood20@gmail.com"},
    docs_url=None if settings.is_production else "/docs", redoc_url=None, openapi_url=None if settings.is_production else "/openapi.json",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[o.strip() for o in settings.cors_origins.split(",") if o.strip()],
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
)


@app.middleware("http")
async def security_headers(request: Request, call_next):
    resp = await call_next(request)
    resp.headers.setdefault("X-Content-Type-Options", "nosniff")
    resp.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
    resp.headers.setdefault("X-Frame-Options", "DENY")
    if settings.is_production:
        resp.headers.setdefault("Strict-Transport-Security", "max-age=31536000; includeSubDomains")
    return resp


for r in (auth.router, requests.router, wallet.router, assistant.router, marketplace.router, civic.router,
          notifications.router, search.router, help_router.router, admin.router):
    app.include_router(r, prefix="/api/v1")

# Uploaded photos are served read-only under unguessable random names. Content types are fixed by extension (jpg/png/webp).
app.mount("/uploads", StaticFiles(directory=str(upload_root())), name="uploads")


@app.get("/health")
def health():
    return {"status": "ok", "env": settings.app_env}
