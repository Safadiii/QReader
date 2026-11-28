"""The owner's setup guide. Every "done" here comes from what is really saved, except the
QR poster step, which only the owner can confirm (printing leaves no trace in the system)."""
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from database.init_db import get_db
from database.schema import (
    LoyaltyProgram, MenuItem, MenuSettings, MobileOrderSettings, Order, OrderStatus, QRCode,
    Store, StoreAsset, StoreSettings, UserRole,
)
from modules.auth.permissions import require_actor

from . import plans

router = APIRouter(tags=["Setup"])

STEPS = ("venue", "look", "ordering", "menu", "loyalty", "team", "qr", "test")
OPTIONAL = {"look", "menu", "loyalty", "team"}  # nice to have; the guide never blocks on them
MANUAL = {"qr"}  # confirmed by the owner


class Step(BaseModel):
    id: str
    done: bool
    optional: bool
    skipped: bool
    detail: str | None = None


class Setup(BaseModel):
    steps: list[Step]
    hidden: bool
    required_done: int
    required_total: int


class SetupChange(BaseModel):
    skip: str | None = Field(default=None, max_length=16)
    unskip: str | None = Field(default=None, max_length=16)
    confirm: str | None = Field(default=None, max_length=16)
    hidden: bool | None = None


def evidence(db: Session, store: Store) -> dict[str, tuple[bool, str | None]]:
    sid = store.id
    settings = db.get(StoreSettings, sid)
    has_logo = db.scalar(select(func.count(StoreAsset.id)).where(StoreAsset.store_id == sid, StoreAsset.kind == "logo")) or 0
    look = bool(has_logo or (settings and (settings.brand_color or (settings.theme not in (None, "alocup", "graphite")))))
    mobile = db.get(MobileOrderSettings, sid)
    menu = db.get(MenuSettings, sid)
    items = db.scalar(select(func.count(MenuItem.id)).where(MenuItem.store_id == sid)) or 0
    loyalty = db.get(LoyaltyProgram, sid)
    staff = plans.staff_count(db, sid)
    scanned = db.scalar(
        select(func.count(Order.id)).join(QRCode, QRCode.order_id == Order.id).where(Order.store_id == sid, QRCode.scanned_at.is_not(None))
    ) or 0
    tested = db.scalar(
        select(func.count(Order.id)).join(QRCode, QRCode.order_id == Order.id).where(
            Order.store_id == sid,
            QRCode.scanned_at.is_not(None),
            Order.status.in_([OrderStatus.READY, OrderStatus.COLLECTED]),
        )
    ) or 0
    return {
        "venue": (bool(store.name.strip()) and bool((store.setup_state or {}).get("venue_saved")), None),
        "look": (look, None),
        # Counter (the receipt QR) always works; this step is choosing car/table on purpose.
        "ordering": (mobile is not None, None),
        "menu": (bool(menu and menu.enabled and items), f"{items}"),
        "loyalty": (bool(loyalty and loyalty.enabled), None),
        "team": (staff > 1, f"{staff}"),
        "qr": (scanned > 0, f"{scanned}"),
        "test": (tested > 0, None),
    }


def build(db: Session, store: Store) -> Setup:
    state = store.setup_state or {}
    skipped = set(state.get("skipped", []))
    confirmed = set(state.get("confirmed", []))
    proof = evidence(db, store)
    steps = []
    for sid in STEPS:
        done, detail = proof[sid]
        if sid in MANUAL and sid in confirmed:
            done = True
        steps.append(Step(id=sid, done=done, optional=sid in OPTIONAL, skipped=sid in skipped and not done, detail=detail))
    required = [s for s in steps if not s.optional]
    return Setup(
        steps=steps,
        hidden=bool(state.get("hidden", False)),
        required_done=sum(1 for s in required if s.done),
        required_total=len(required),
    )


@router.get("/stores/{store_id}/setup", response_model=Setup)
def get_setup(store_id: UUID, actor_id: UUID, db: Session = Depends(get_db)):
    require_actor(db, store_id, actor_id, UserRole.MANAGER)
    store = db.get(Store, store_id)
    if store is None:
        raise HTTPException(status_code=404, detail="Store not found")
    return build(db, store)


@router.put("/stores/{store_id}/setup", response_model=Setup)
def change_setup(store_id: UUID, actor_id: UUID, body: SetupChange, db: Session = Depends(get_db)):
    require_actor(db, store_id, actor_id, UserRole.MANAGER)
    store = db.get(Store, store_id)
    if store is None:
        raise HTTPException(status_code=404, detail="Store not found")
    state = dict(store.setup_state or {})
    skipped = set(state.get("skipped", []))
    confirmed = set(state.get("confirmed", []))
    if body.skip in OPTIONAL:
        skipped.add(body.skip)
    if body.unskip:
        skipped.discard(body.unskip)
    if body.confirm in MANUAL:
        confirmed.add(body.confirm)
    if body.hidden is not None:
        state["hidden"] = body.hidden
    state["skipped"] = sorted(skipped)
    state["confirmed"] = sorted(confirmed)
    store.setup_state = state  # a new dict, so SQLAlchemy sees the change
    db.commit()
    return build(db, store)
