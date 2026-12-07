# COMMONGROUND — Copyright (c) 2026 Shaik Mudwar Masood. All rights reserved.
from pydantic_settings import BaseSettings, SettingsConfigDict

KNOWN_DEFAULT_SECRETS = {"dev-only-secret-change-me", "change-me-to-a-long-random-string", "change-me", "secret", ""}


class Settings(BaseSettings):
    # development | production. In production the app refuses to start with a weak/default JWT secret.
    app_env: str = "development"
    database_url: str = "postgresql+psycopg2://postgres:postgres@localhost:5432/commonground"
    jwt_secret: str = "dev-only-secret-change-me"
    jwt_algorithm: str = "HS256"
    access_token_minutes: int = 60 * 24
    cors_origins: str = "http://localhost:3000"

    # Schema migrations (Alembic). When true the API runs `alembic upgrade head` at start-up (additive migrations only).
    auto_migrate: bool = True

    # Uploads (LOLEX listing photos, civic complaint photos). Files are validated by content, renamed, and size-capped.
    upload_dir: str = "uploads"
    max_upload_mb: int = 5

    # LOLA AI — leave AI_PROVIDER=none to run in deterministic rules-only mode.
    ai_provider: str = "none"  # none | anthropic | openai (OpenAI-compatible)
    ai_api_key: str = ""
    ai_model: str = ""
    ai_base_url: str = ""

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    @property
    def is_production(self) -> bool:
        return self.app_env.lower() in ("production", "prod")

    @property
    def max_upload_bytes(self) -> int:
        return max(1, self.max_upload_mb) * 1024 * 1024

    def assert_safe(self) -> None:
        """Called at start-up. A production deployment must never run with a known or short secret."""
        if self.is_production:
            if self.jwt_secret in KNOWN_DEFAULT_SECRETS or len(self.jwt_secret) < 32:
                raise RuntimeError(
                    "Refusing to start: APP_ENV=production requires JWT_SECRET to be a unique random value of at least 32 characters."
                )
            if "*" in [o.strip() for o in self.cors_origins.split(",")]:
                raise RuntimeError("Refusing to start: CORS_ORIGINS must list explicit origins in production.")


settings = Settings()
