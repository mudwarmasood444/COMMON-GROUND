# COMMONGROUND — Copyright (c) 2026 Shaik Mudwar Masood. All rights reserved.
"""Safe image uploads.

- The file type is decided from the file's own bytes (magic numbers), never from the client's filename or Content-Type.
- Stored under a random UUID name; the original filename is discarded (no path traversal, no overwrite).
- Size capped while reading, so an oversized upload is rejected without being fully loaded.
"""
import uuid
from pathlib import Path

from fastapi import HTTPException, UploadFile

from ..config import settings
from .imagetypes import sniff_image


def upload_root() -> Path:
    root = Path(settings.upload_dir).resolve()
    root.mkdir(parents=True, exist_ok=True)
    return root


def save_image(file: UploadFile, kind: str) -> str:
    """Validate and store; returns the path relative to the upload root (e.g. 'listings/ab12….jpg')."""
    limit = settings.max_upload_bytes
    data = file.file.read(limit + 1)
    if len(data) > limit:
        raise HTTPException(413, f"Image is larger than {settings.max_upload_mb} MB")
    if not data:
        raise HTTPException(400, "Empty file")
    ext = sniff_image(data)
    if ext is None:
        raise HTTPException(415, "Only JPEG, PNG or WebP images are accepted")
    folder = upload_root() / kind
    folder.mkdir(parents=True, exist_ok=True)
    name = f"{uuid.uuid4().hex}.{ext}"
    (folder / name).write_bytes(data)
    return f"{kind}/{name}"


def delete_file(rel_path: str) -> None:
    """Best-effort removal; confined to the upload root."""
    try:
        root = upload_root()
        target = (root / rel_path).resolve()
        if root in target.parents and target.is_file():
            target.unlink()
    except OSError:
        pass
