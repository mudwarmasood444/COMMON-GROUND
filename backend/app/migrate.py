# COMMONGROUND — Copyright (c) 2026 Shaik Mudwar Masood. All rights reserved.
"""Programmatic Alembic upgrade used at API start-up (and by `python -m app.cli migrate`).

Safety:
- Migrations are additive (new tables / new columns with defaults / new indexes). Nothing is dropped or recreated.
- Before applying pending migrations to a SQLite file, the file is copied to `<name>.bak-<timestamp>`.
  For PostgreSQL take a `pg_dump` first (documented in the README); this module cannot do that for you.
"""
import logging
import shutil
from datetime import datetime
from pathlib import Path

from .config import settings

log = logging.getLogger("commonground.migrate")
BACKEND_DIR = Path(__file__).resolve().parent.parent


def _alembic_config():
    from alembic.config import Config
    cfg = Config(str(BACKEND_DIR / "alembic.ini"))
    cfg.set_main_option("script_location", str(BACKEND_DIR / "alembic"))
    cfg.attributes["configure_logger"] = False
    return cfg


def _sqlite_path() -> Path | None:
    url = settings.database_url
    if not url.startswith("sqlite") or ":memory:" in url:
        return None
    raw = url.split("///", 1)[-1]
    p = Path(raw)
    return p if p.is_absolute() else (Path.cwd() / p)


def pending() -> bool:
    from alembic.runtime.migration import MigrationContext
    from alembic.script import ScriptDirectory
    from .database import engine
    head = ScriptDirectory.from_config(_alembic_config()).get_current_head()
    with engine.connect() as conn:
        return MigrationContext.configure(conn).get_current_revision() != head


def upgrade_to_head() -> None:
    from alembic import command
    if pending():
        db_file = _sqlite_path()
        if db_file and db_file.exists() and db_file.stat().st_size > 0:
            backup = db_file.with_name(f"{db_file.name}.bak-{datetime.now():%Y%m%d-%H%M%S}")
            shutil.copy2(db_file, backup)
            log.warning("Database backed up to %s before migrating", backup)
        else:
            log.warning("Applying database migrations. For PostgreSQL, make sure you have a recent pg_dump backup.")
        command.upgrade(_alembic_config(), "head")
        log.info("Database is at the latest schema.")
