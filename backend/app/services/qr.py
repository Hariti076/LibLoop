import io
import uuid
from pathlib import Path

import qrcode
from qrcode.constants import ERROR_CORRECT_M

from app.config import get_settings

QR_DIR = Path(__file__).resolve().parents[2] / "qr_assets"
QR_DIR.mkdir(parents=True, exist_ok=True)


def generate_copy_uid() -> str:
    return f"LL-{uuid.uuid4().hex[:12].upper()}"


def generate_library_id(role: str) -> str:
    prefix = "LIB" if role == "librarian" else "STU"
    return f"{prefix}-{uuid.uuid4().hex[:10].upper()}"


def qr_payload_for_copy(copy_uid: str) -> str:
    settings = get_settings()
    return f"{settings.frontend_url.rstrip('/')}/scan/{copy_uid}"


def make_qr_image(data: str) -> bytes:
    qr = qrcode.QRCode(version=None, error_correction=ERROR_CORRECT_M, box_size=8, border=2)
    qr.add_data(data)
    qr.make(fit=True)
    img = qr.make_image(fill_color="#123D32", back_color="white")
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return buf.getvalue()


def save_qr_png(copy_uid: str, payload: str | None = None) -> Path:
    data = payload or qr_payload_for_copy(copy_uid)
    path = QR_DIR / f"{copy_uid}.png"
    path.write_bytes(make_qr_image(data))
    return path
