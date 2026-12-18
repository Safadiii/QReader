"""What the web server's Apple Wallet web service needs from the database. The web server checks
Apple's per-pass token first; these routes sit behind the usual API key."""

from datetime import datetime
from uuid import UUID

import httpx
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.dialects.postgresql import insert
from database.schema import GoogleWalletPass, LoyaltyJob
from .google import issue, google_public
from .services import serial_for
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from database.init_db import get_db
from database.schema import UserRole, WalletDesignRequest
from modules.auth.permissions import require_actor
from modules.billing import plans

from .services import WalletService

router = APIRouter(tags=["Wallet"])


class GoogleRequest(BaseModel):
    store_id: UUID
    code: str = Field(pattern="^[A-Z0-9]{8}$")


@router.post("/wallet/google")
def google_pass(body: GoogleRequest, db: Session = Depends(get_db)):
    plans.require(db, body.store_id, "loyalty")
    if not google_public():
        raise HTTPException(503,"Google Wallet is not configured")
    serial = serial_for(body.store_id,body.code)
    state = WalletService(db).card(serial)
    if not state:
        raise HTTPException(404,"Card unavailable")
    db.commit()
    try:
        url = issue(state)
    except (httpx.HTTPError,KeyError,ValueError) as exc:
        status = exc.response.status_code if isinstance(exc,httpx.HTTPStatusError) else "unavailable"
        print(f"Google Wallet issue failed ({status})")
        raise HTTPException(502,"Google Wallet unavailable") from None
    db.execute(insert(GoogleWalletPass).values(serial=serial).on_conflict_do_nothing())
    # Re-read balances in the worker in case a purchase landed during issuance.
    db.add(LoyaltyJob(store_id=body.store_id,code=body.code,channel="google"))
    db.commit()
    return {"url":url}


class Registration(BaseModel):
    device: str = Field(min_length=1, max_length=64)
    pass_type: str = Field(min_length=1, max_length=120)
    serial: str = Field(min_length=1, max_length=80)
    push_token: str = Field(default="", max_length=200)


@router.post("/wallet/register")
def register(body: Registration, db: Session = Depends(get_db)):
    if not body.push_token:
        raise HTTPException(status_code=422, detail="push_token is required")
    return {"created": WalletService(db).register(body.device, body.pass_type, body.serial, body.push_token)}


@router.post("/wallet/unregister")
def unregister(body: Registration, db: Session = Depends(get_db)):
    WalletService(db).unregister(body.device, body.pass_type, body.serial)
    return {"ok": True}


@router.get("/wallet/devices/{device}/{pass_type}")
def updated(device: str, pass_type: str, since: float | None = None, db: Session = Depends(get_db)):
    serials, tag = WalletService(db).updated_since(device, pass_type, since)
    return {"serials": serials, "tag": tag}


@router.get("/wallet/cards/{serial}")
def card(serial: str, db: Session = Depends(get_db)):
    found = WalletService(db).card(serial)
    if found is None:
        raise HTTPException(status_code=404, detail="No such card")
    return found


# --- A café asks the alocup team to design its own Wallet logo -----------------------------------

class DesignRequestBody(BaseModel):
    note: str = Field(default="", max_length=500)


class DesignRequestState(BaseModel):
    requested: bool
    requested_at: datetime | None = None
    note: str = ""


def _design_state(row: WalletDesignRequest | None) -> DesignRequestState:
    if row is None:
        return DesignRequestState(requested=False)
    return DesignRequestState(requested=True, requested_at=row.requested_at, note=row.note)


@router.get("/stores/{store_id}/wallet-design", response_model=DesignRequestState)
def get_design_request(store_id: UUID, actor_id: UUID, db: Session = Depends(get_db)):
    require_actor(db, store_id, actor_id, UserRole.STAFF)
    return _design_state(db.get(WalletDesignRequest, store_id))


@router.post("/stores/{store_id}/wallet-design", response_model=DesignRequestState)
def ask_for_design(store_id: UUID, actor_id: UUID, body: DesignRequestBody, db: Session = Depends(get_db)):
    """Pro and Custom cafés (the plans with the loyalty card) ask us to design their Wallet logo."""
    require_actor(db, store_id, actor_id, UserRole.MANAGER)
    plans.require(db, store_id, "loyalty")
    row = db.get(WalletDesignRequest, store_id)
    note = " ".join(body.note.split())
    if row is None:
        row = WalletDesignRequest(store_id=store_id, note=note)
        db.add(row)
    else:
        row.note = note
    db.commit()
    db.refresh(row)
    return _design_state(row)


@router.delete("/stores/{store_id}/wallet-design", response_model=DesignRequestState)
def withdraw_design_request(store_id: UUID, actor_id: UUID, db: Session = Depends(get_db)):
    require_actor(db, store_id, actor_id, UserRole.MANAGER)
    row = db.get(WalletDesignRequest, store_id)
    if row is not None:
        db.delete(row)
        db.commit()
    return DesignRequestState(requested=False)
