"""What the web server's Apple Wallet web service needs from the database. The web server checks
Apple's per-pass token first; these routes sit behind the usual API key."""

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from database.init_db import get_db

from .services import WalletService

router = APIRouter(tags=["Wallet"])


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
