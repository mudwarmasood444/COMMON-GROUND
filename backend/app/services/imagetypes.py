# COMMONGROUND — Copyright (c) 2026 Shaik Mudwar Masood. All rights reserved.
def sniff_image(data: bytes) -> str | None:
    """Return 'jpg' | 'png' | 'webp' from the file's magic bytes, else None. The client's filename/Content-Type are never trusted."""
    if data[:3] == b"\xff\xd8\xff":
        return "jpg"
    if data[:8] == b"\x89PNG\r\n\x1a\n":
        return "png"
    if data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return "webp"
    return None
