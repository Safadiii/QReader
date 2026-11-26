"""Branches: the locations of one store, how each serves customers, and the screens at each."""

import secrets
from datetime import datetime
from uuid import UUID
from zoneinfo import ZoneInfo

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from database.init_db import get_db
from database.schema import Branch, Device, Order, Store, UserRole
from modules.auth.permissions import require_actor

from .schemas import BranchBody, BranchOut, DeviceBody, DeviceOut, PublicBranch, QueueTicket

router = APIRouter(tags=["Branches"])

MAX_BRANCHES = 20
MAX_DEVICES = 20
# Each branch counts its own queue from 1: the same number can exist in two branches, never twice in one.


def _token() -> str:
    return secrets.token_urlsafe(24)


def _branch(db: Session, store_id: UUID, branch_id: UUID) -> Branch:
    branch = db.get(Branch, branch_id)
    if branch is None or branch.store_id != store_id:
        raise HTTPException(status_code=404, detail="Branch not found")
    return branch


def _out(b: Branch) -> BranchOut:
    return BranchOut(
        id=b.id, name=b.name, mode=b.mode, whatsapp_number=b.whatsapp_number, token=b.token,
        is_active=b.is_active, created_at=b.created_at,
        devices=[DeviceOut(id=d.id, name=d.name, kind=d.kind, token=d.token) for d in b.devices],
    )


def _check(body: BranchBody) -> None:
    if body.mode == "whatsapp" and not body.whatsapp_number:
        raise HTTPException(status_code=422, detail="Add the WhatsApp number customers should message.")


@router.get("/stores/{store_id}/branches", response_model=list[BranchOut])
def list_branches(store_id: UUID, actor_id: UUID, db: Session = Depends(get_db)):
    require_actor(db, store_id, actor_id, UserRole.STAFF)
    rows = db.scalars(select(Branch).where(Branch.store_id == store_id).order_by(Branch.created_at)).all()
    return [_out(b) for b in rows]


@router.post("/stores/{store_id}/branches", response_model=BranchOut, status_code=201)
def create_branch(store_id: UUID, body: BranchBody, actor_id: UUID, db: Session = Depends(get_db)):
    require_actor(db, store_id, actor_id, UserRole.MANAGER)
    _check(body)
    count = db.scalar(select(func.count()).select_from(Branch).where(Branch.store_id == store_id)) or 0
    if count >= MAX_BRANCHES:
        raise HTTPException(status_code=409, detail="That is the most branches one account can have.")
    branch = Branch(
        store_id=store_id, name=body.name, mode=body.mode,
        whatsapp_number=body.whatsapp_number if body.mode == "whatsapp" else None, token=_token(),
    )
    db.add(branch)
    db.commit()
    db.refresh(branch)
    return _out(branch)


@router.patch("/stores/{store_id}/branches/{branch_id}", response_model=BranchOut)
def update_branch(store_id: UUID, branch_id: UUID, body: BranchBody, actor_id: UUID, db: Session = Depends(get_db)):
    require_actor(db, store_id, actor_id, UserRole.MANAGER)
    _check(body)
    branch = _branch(db, store_id, branch_id)
    branch.name = body.name
    branch.mode = body.mode
    branch.whatsapp_number = body.whatsapp_number if body.mode == "whatsapp" else None
    db.commit()
    db.refresh(branch)
    return _out(branch)


@router.delete("/stores/{store_id}/branches/{branch_id}", status_code=204)
def delete_branch(store_id: UUID, branch_id: UUID, actor_id: UUID, db: Session = Depends(get_db)):
    """Its screens go with it. Orders it took stay, just without a branch."""
    require_actor(db, store_id, actor_id, UserRole.OWNER)
    db.delete(_branch(db, store_id, branch_id))
    db.commit()


@router.post("/stores/{store_id}/branches/{branch_id}/regenerate", response_model=BranchOut)
def regenerate_branch_link(store_id: UUID, branch_id: UUID, actor_id: UUID, db: Session = Depends(get_db)):
    """The queue / WhatsApp link leaked or the printed QR was copied: the old one stops working."""
    require_actor(db, store_id, actor_id, UserRole.MANAGER)
    branch = _branch(db, store_id, branch_id)
    branch.token = _token()
    db.commit()
    db.refresh(branch)
    return _out(branch)


# ------------------------------------------------------------------ devices

@router.post("/stores/{store_id}/branches/{branch_id}/devices", response_model=BranchOut, status_code=201)
def add_device(store_id: UUID, branch_id: UUID, body: DeviceBody, actor_id: UUID, db: Session = Depends(get_db)):
    require_actor(db, store_id, actor_id, UserRole.MANAGER)
    branch = _branch(db, store_id, branch_id)
    if len(branch.devices) >= MAX_DEVICES:
        raise HTTPException(status_code=409, detail="That is the most screens one branch can have.")
    db.add(Device(branch_id=branch.id, name=body.name, kind=body.kind, token=_token()))
    db.commit()
    db.refresh(branch)
    return _out(branch)


@router.delete("/stores/{store_id}/branches/{branch_id}/devices/{device_id}", response_model=BranchOut)
def remove_device(store_id: UUID, branch_id: UUID, device_id: UUID, actor_id: UUID, db: Session = Depends(get_db)):
    require_actor(db, store_id, actor_id, UserRole.MANAGER)
    branch = _branch(db, store_id, branch_id)
    device = db.get(Device, device_id)
    if device is None or device.branch_id != branch.id:
        raise HTTPException(status_code=404, detail="Screen not found")
    db.delete(device)
    db.commit()
    db.refresh(branch)
    return _out(branch)


@router.post("/stores/{store_id}/branches/{branch_id}/devices/{device_id}/regenerate", response_model=BranchOut)
def regenerate_device(store_id: UUID, branch_id: UUID, device_id: UUID, actor_id: UUID, db: Session = Depends(get_db)):
    """A lost iPad or a leaked link: the old link stops working at once."""
    require_actor(db, store_id, actor_id, UserRole.MANAGER)
    branch = _branch(db, store_id, branch_id)
    device = db.get(Device, device_id)
    if device is None or device.branch_id != branch.id:
        raise HTTPException(status_code=404, detail="Screen not found")
    device.token = _token()
    db.commit()
    db.refresh(branch)
    return _out(branch)


# ------------------------------------------------------------------ public (customer's phone)

def _by_token(db: Session, token: str) -> Branch:
    if not token or len(token) > 64:
        raise HTTPException(status_code=404, detail="Not found")
    branch = db.scalar(select(Branch).where(Branch.token == token))
    if branch is None or not branch.is_active:
        raise HTTPException(status_code=404, detail="Not found")
    return branch


@router.get("/branch-links/{token}", response_model=PublicBranch)
def public_branch(token: str, db: Session = Depends(get_db)):
    branch = _by_token(db, token)
    store = db.get(Store, branch.store_id)
    return PublicBranch(
        store_id=branch.store_id, store_name=store.name if store else "", name=branch.name,
        mode=branch.mode, whatsapp_number=branch.whatsapp_number,
    )


@router.post("/branch-links/{token}/queue", response_model=QueueTicket, status_code=201)
def take_queue_number(token: str, db: Session = Depends(get_db)):
    """The reception QR: hands the customer the next queue number and a tracking page for it."""
    # Imported here: the order and QR modules import this package's neighbours.
    from modules.orders.schemas import OrderCreate
    from modules.orders.services import OrderService
    from modules.qr.services import QRService

    branch = _by_token(db, token)
    if branch.mode != "queue":
        raise HTTPException(status_code=409, detail="This branch does not hand out queue numbers.")
    store = db.get(Store, branch.store_id)
    today = datetime.now(ZoneInfo(store.timezone)).date()
    for _ in range(4):
        top = db.scalar(
            select(func.max(Order.order_number)).where(
                Order.store_id == store.id, Order.branch_id == branch.id, Order.order_date == today
            )
        ) or 0
        try:
            order = OrderService(db).create_order(
                OrderCreate(store_id=store.id, order_number=top + 1, branch_id=branch.id)
            )
            break
        except HTTPException as err:
            if err.status_code != 409:
                raise
    else:
        raise HTTPException(status_code=409, detail="Busy right now, try again.")
    qr = QRService(db).create_or_get(order.id)
    return QueueTicket(token=qr.tracking_url.rstrip("/").split("/")[-1], order_number=order.order_number)


@router.get("/stores/{store_id}/branch-names")
def branch_names(store_id: UUID, db: Session = Depends(get_db)):
    """Just ids and names, for "which branch?" when a typed order number exists in more than one."""
    rows = db.scalars(
        select(Branch).where(Branch.store_id == store_id, Branch.is_active.is_(True)).order_by(Branch.created_at)
    ).all()
    return [{"id": str(b.id), "name": b.name} for b in rows]
