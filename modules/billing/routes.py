"""Plans: what a store has and uses (for its owner), and the alocup team's controls (for admins).

Online payment is not connected yet: owners can ask for a plan, and an admin sets it here.
Paid access is only ever set server-side by an admin (or, later, by a verified payment webhook),
never by a browser redirect.
"""
import os
from datetime import datetime, timedelta
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from database.init_db import get_db
from database.schema import Branch, Store, User, UserRole, WalletDesignRequest
from modules.auth.permissions import require_actor

from . import plans

router = APIRouter(tags=["Billing"])


class Usage(BaseModel):
    orders_this_month: int
    orders_limit: int | None
    staff: int
    staff_limit: int | None
    branches: int


class PlanState(BaseModel):
    store_id: UUID
    plan: str  # what applies right now
    source: str  # comp | trial | paid | free
    stored_plan: str
    trial_ends_at: datetime | None
    features: list[str]
    requested: str | None
    requested_at: datetime | None
    usage: Usage


def state(db: Session, store: Store) -> PlanState:
    plan, source = plans.effective(store)
    limits = plans.LIMITS.get(plan, plans.LIMITS["free"])
    branches = db.scalar(select(func.count(Branch.id)).where(Branch.store_id == store.id)) or 0
    return PlanState(
        store_id=store.id,
        plan=plan,
        source=source,
        stored_plan=store.plan,
        trial_ends_at=store.trial_ends_at,
        features=sorted(plans.FEATURES.get(plan, set())),
        requested=store.plan_requested,
        requested_at=store.plan_requested_at,
        usage=Usage(
            orders_this_month=plans.orders_this_month(db, store.id),
            orders_limit=limits["monthly_orders"],
            staff=plans.staff_count(db, store.id),
            staff_limit=limits["staff"],
            branches=branches,
        ),
    )


def _store(db: Session, store_id: UUID) -> Store:
    store = db.get(Store, store_id)
    if store is None:
        raise HTTPException(status_code=404, detail="Store not found")
    return store


@router.get("/stores/{store_id}/plan", response_model=PlanState)
def get_plan(store_id: UUID, actor_id: UUID, db: Session = Depends(get_db)):
    require_actor(db, store_id, actor_id, UserRole.STAFF)
    return state(db, _store(db, store_id))


class PlanRequest(BaseModel):
    plan: str = Field(pattern="^(basic|pro|custom)$")


@router.post("/stores/{store_id}/plan/request", response_model=PlanState)
def request_plan(store_id: UUID, actor_id: UUID, body: PlanRequest, db: Session = Depends(get_db)):
    """The owner asks for a plan. Nothing changes until an admin (or a verified payment) sets it."""
    require_actor(db, store_id, actor_id, UserRole.OWNER)
    store = _store(db, store_id)
    store.plan_requested = body.plan
    store.plan_requested_at = plans.now()
    db.commit()
    return state(db, store)


@router.delete("/stores/{store_id}/plan/request", response_model=PlanState)
def cancel_request(store_id: UUID, actor_id: UUID, db: Session = Depends(get_db)):
    require_actor(db, store_id, actor_id, UserRole.OWNER)
    store = _store(db, store_id)
    store.plan_requested = None
    store.plan_requested_at = None
    db.commit()
    return state(db, store)


# --- alocup team ------------------------------------------------------------------------------

def admin_phones() -> set[str]:
    return {p.strip() for p in os.getenv("ALOCUP_ADMIN_PHONES", "").split(",") if p.strip()}


def require_admin(db: Session, actor_id: UUID) -> User:
    actor = db.get(User, actor_id)
    if actor is None or not actor.is_active or actor.phone not in admin_phones():
        raise HTTPException(status_code=403, detail="Not allowed")
    return actor


class AdminStore(PlanState):
    name: str
    owner: str | None
    owner_phone: str | None
    created_at: datetime
    plan_updated_at: datetime | None
    # A café asking us to design its Apple Wallet logo, until we mark it done.
    wallet_design_requested_at: datetime | None = None
    wallet_design_note: str | None = None


def _admin_store(db: Session, store: Store) -> "AdminStore":
    owner = db.scalar(select(User).where(User.store_id == store.id, User.role == UserRole.OWNER).order_by(User.created_at))
    design = db.get(WalletDesignRequest, store.id)
    return AdminStore(
        **state(db, store).model_dump(),
        name=store.name,
        owner=owner.name if owner else None,
        owner_phone=owner.phone if owner else None,
        created_at=store.created_at,
        plan_updated_at=store.plan_updated_at,
        wallet_design_requested_at=design.requested_at if design else None,
        wallet_design_note=design.note if design else None,
    )


@router.get("/admin/check")
def admin_check(actor_id: UUID, db: Session = Depends(get_db)):
    actor = db.get(User, actor_id)
    return {"admin": bool(actor and actor.is_active and actor.phone in admin_phones())}


@router.get("/admin/stores", response_model=list[AdminStore])
def admin_stores(actor_id: UUID, db: Session = Depends(get_db)):
    require_admin(db, actor_id)
    out = [_admin_store(db, store) for store in db.scalars(select(Store).order_by(Store.created_at.desc()))]
    return out


class AdminPlanChange(BaseModel):
    plan: str = Field(pattern="^(free|basic|pro|custom)$")
    # True: given free by the team (no trial, no billing). False: a normal (paid or free) plan.
    comp: bool
    # Trial: None leaves it, 0 ends it now, N (1-90) runs a Pro trial for N more days from today.
    trial_days: int | None = Field(default=None, ge=0, le=90)


@router.put("/admin/stores/{store_id}/plan", response_model=AdminStore)
def admin_set_plan(store_id: UUID, actor_id: UUID, body: AdminPlanChange, db: Session = Depends(get_db)):
    require_admin(db, actor_id)
    store = _store(db, store_id)
    store.plan = body.plan
    store.plan_comp = body.comp
    if body.trial_days is not None:
        store.trial_ends_at = None if body.trial_days == 0 else plans.now() + timedelta(days=body.trial_days)
    store.plan_updated_at = plans.now()
    # A request is answered once a plan is set.
    store.plan_requested = None
    store.plan_requested_at = None
    db.commit()
    return _admin_store(db, store)


@router.delete("/admin/stores/{store_id}/wallet-design", response_model=AdminStore)
def admin_design_done(store_id: UUID, actor_id: UUID, db: Session = Depends(get_db)):
    """The team designed the café's Wallet logo: the request is closed."""
    require_admin(db, actor_id)
    store = _store(db, store_id)
    row = db.get(WalletDesignRequest, store_id)
    if row is not None:
        db.delete(row)
        db.commit()
    return _admin_store(db, store)
