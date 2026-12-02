"""One-time sign-in codes: make one, send it on WhatsApp, check it once."""

import hashlib
import hmac
import os
import secrets
from datetime import datetime, timedelta, timezone

from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from database.schema import LoginCode, User
from .phone import normalize_phone
from .whatsapp import send_code

CODE_MINUTES = 10
MAX_TRIES = 5
MAX_SENDS = 3          # per number, per 10 minutes
MIN_GAP_SECONDS = 30   # between two sends to one number


def _hash(phone: str, code: str) -> str:
    key = (os.getenv("API_KEY") or "dev").encode()
    return hmac.new(key, f"{phone}:{code}".encode(), hashlib.sha256).hexdigest()


def _key(raw: str) -> str:
    try:
        return normalize_phone(raw)
    except ValueError:
        raise HTTPException(status_code=422, detail="Check the phone number") from None


def request_code(db: Session, raw_phone: str) -> None:
    """Sends a code when this number belongs to a member. Answers the same either way,
    so nobody can probe which numbers have accounts."""
    phone = _key(raw_phone)
    now = datetime.now(timezone.utc)

    recent = db.scalars(
        select(LoginCode.created_at).where(LoginCode.phone == phone, LoginCode.created_at > now - timedelta(minutes=CODE_MINUTES))
    ).all()
    if len(recent) >= MAX_SENDS or (recent and now - max(recent) < timedelta(seconds=MIN_GAP_SECONDS)):
        raise HTTPException(status_code=429, detail="Too many codes. Wait a little.")

    user = db.scalar(select(User).where(User.phone == phone))
    # A row is stored for unknown numbers too, so the limits above behave the same for everyone.
    code = f"{secrets.randbelow(1_000_000):06d}"
    db.add(LoginCode(phone=phone, code_hash=_hash(phone, code), expires_at=now + timedelta(minutes=CODE_MINUTES)))
    db.commit()
    if user is not None and user.is_active:
        send_code(phone, code)


def check_code(db: Session, raw_phone: str, code: str) -> User:
    """Returns the member when the code is right (once), else 401."""
    phone = _key(raw_phone)
    now = datetime.now(timezone.utc)
    wrong = HTTPException(status_code=401, detail="Wrong or expired code")

    row = db.scalar(
        select(LoginCode)
        .where(LoginCode.phone == phone, LoginCode.used_at.is_(None), LoginCode.expires_at > now)
        .order_by(LoginCode.created_at.desc())
        .limit(1)
    )
    if row is None or row.attempts >= MAX_TRIES:
        raise wrong
    row.attempts += 1
    if not hmac.compare_digest(row.code_hash, _hash(phone, code.strip())):
        db.commit()
        raise wrong
    row.used_at = now
    db.commit()

    user = db.scalar(select(User).where(User.phone == phone))
    if user is None or not user.is_active:
        raise wrong
    return user
