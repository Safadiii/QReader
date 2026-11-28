"""What each plan includes, and the one place the backend checks it.

Keep in step with the website's pricing (web/lib/site.ts PRICES and the homepage copy):
  Free    up to 100 guests (orders) a month, the QR pager, the barista screen, 1 staff account
  Basic   unlimited guests, your logo and colours, 3 staff accounts
  Pro     everything in Basic + car and table orders, the menu, the loyalty card, analytics, unlimited staff
  Custom  everything in Pro + more branches (priced per branch by the team)

Which plan applies right now ("effective"):
  1. a plan given by the alocup team (plan_comp) applies as is, no trial, no billing;
  2. otherwise, during a trial (trial_ends_at in the future), Pro;
  3. otherwise the stored plan (paid, or Free).
"""
from datetime import datetime, timedelta, timezone
from uuid import UUID

from fastapi import HTTPException
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from database.schema import Order, Store, User

PLANS = ("free", "basic", "pro", "custom")
TRIAL_DAYS = 14

# None means unlimited.
LIMITS: dict[str, dict[str, int | None]] = {
    "free": {"monthly_orders": 100, "staff": 1},
    "basic": {"monthly_orders": None, "staff": 3},
    "pro": {"monthly_orders": None, "staff": None},
    "custom": {"monthly_orders": None, "staff": None},
}

FEATURES: dict[str, set[str]] = {
    "free": set(),
    "basic": {"branding"},
    "pro": {"branding", "mobile_orders", "menu", "loyalty", "analytics"},
    "custom": {"branding", "mobile_orders", "menu", "loyalty", "analytics", "branches"},
}

# The cheapest plan with each feature, for the "upgrade to …" message.
NEEDS = {"branding": "basic", "mobile_orders": "pro", "menu": "pro", "loyalty": "pro", "analytics": "pro", "branches": "custom"}


def now() -> datetime:
    return datetime.now(timezone.utc)


def effective(store: Store) -> tuple[str, str]:
    """(plan, source) where source is "comp", "trial", "paid" or "free"."""
    if store.plan_comp:
        return store.plan, "comp"
    if store.trial_ends_at and store.trial_ends_at > now():
        return "pro", "trial"
    return store.plan, ("free" if store.plan == "free" else "paid")


def _store(db: Session, store_id: UUID) -> Store:
    store = db.get(Store, store_id)
    if store is None:
        raise HTTPException(status_code=404, detail="Store not found")
    return store


def has(db: Session, store_id: UUID, feature: str) -> bool:
    plan, _ = effective(_store(db, store_id))
    return feature in FEATURES.get(plan, set())


def require(db: Session, store_id: UUID, feature: str) -> None:
    """Raises 402 with a readable line when the store's plan does not include `feature`."""
    if not has(db, store_id, feature):
        need = NEEDS.get(feature, "pro")
        raise HTTPException(status_code=402, detail=f"plan_required:{feature}:{need}")


def month_start(store: Store) -> datetime:
    t = now()
    return t.replace(day=1, hour=0, minute=0, second=0, microsecond=0)


def orders_this_month(db: Session, store_id: UUID) -> int:
    store = _store(db, store_id)
    return db.scalar(select(func.count(Order.id)).where(Order.store_id == store_id, Order.created_at >= month_start(store))) or 0


def staff_count(db: Session, store_id: UUID) -> int:
    return db.scalar(select(func.count(User.id)).where(User.store_id == store_id, User.is_active.is_(True))) or 0


def require_room(db: Session, store_id: UUID, what: str) -> None:
    """402 when one more order / staff member would go over the plan's limit."""
    plan, _ = effective(_store(db, store_id))
    limit = LIMITS.get(plan, LIMITS["free"]).get(what)
    if limit is None:
        return
    used = orders_this_month(db, store_id) if what == "monthly_orders" else staff_count(db, store_id)
    if used >= limit:
        raise HTTPException(status_code=402, detail=f"plan_limit:{what}:{limit}")


def start_trial(store: Store) -> None:
    """A new store: Free, with a Pro trial."""
    store.plan = "free"
    store.plan_comp = False
    store.trial_ends_at = now() + timedelta(days=TRIAL_DAYS)
    store.plan_updated_at = now()
