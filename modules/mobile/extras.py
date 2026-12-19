"""The parts of phone ordering beyond the basic cart: prices with discounts and tips, pickup times,
accepting orders, refunds, waiter calls, phone checks, and what sells well.

Money is always whole cents (lira kuruş). The server works out every price; the phone only says
which items, how many, which code and how much tip.
"""
import hashlib
import hmac
import os
import secrets
import time
from collections import Counter
from datetime import datetime, timedelta, timezone
from uuid import UUID
from zoneinfo import ZoneInfo

from fastapi import HTTPException
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from database.schema import (
    DiscountCode,
    MenuItem,
    MobileOrder,
    Order,
    OrderItem,
    OrderRefund,
    OrderStatus,
    PhoneCode,
    Store,
    WaiterCall,
)
from modules.auth.phone import normalize_phone

from .schemas import (
    DiscountBody,
    DiscountList,
    DiscountOut,
    LineOut,
    PhoneOrder,
    PhoneOrderList,
    PhoneToken,
    QuoteOut,
    RefundBody,
    RefundOut,
    WaiterAck,
    WaiterCallList,
    WaiterCallOut,
)

PHONE_CODE_MINUTES = 10
PHONE_MAX_TRIES = 5
PHONE_MAX_SENDS = 3          # per number, per 10 minutes
PHONE_MIN_GAP_SECONDS = 30
STORE_MAX_SENDS = 40         # per café, per 10 minutes: caps what an abuser can make a café pay
TOKEN_MINUTES = 30
MAX_OPEN_WAITER_CALLS = 25
BEST_SELLER_MIN_UNITS = 3
SLOT_MINUTES = 15


def _key() -> bytes:
    return (os.getenv("API_KEY") or "dev").encode()


def now_utc() -> datetime:
    return datetime.now(timezone.utc)


def release_discount(db, order):
    # Called under the order lock only on transition into cancelled.
    mo = db.get(MobileOrder, order.id)
    if mo and mo.discount_code:
        code = db.scalar(select(DiscountCode).where(
            DiscountCode.store_id == order.store_id, DiscountCode.code == mo.discount_code,
            DiscountCode.created_at <= order.created_at
        ).with_for_update().execution_options(populate_existing=True))
        if code and code.uses:
            code.uses -= 1


class ExtraService:
    def __init__(self, db: Session):
        self.db = db

    # --- prices ------------------------------------------------------------------------------

    def price(self, store_id: UUID, lines: list[OrderItem],
              code: str | None, tip_cents: int, tips_enabled: bool, redeem: bool = False) -> QuoteOut:
        """Subtotal, discount, tip and total for a cart. With `redeem` the code's use is counted
        (the row is locked first so a code with one use left cannot be spent twice)."""
        subtotal = sum(i.unit_cents * i.qty for i in lines)
        discount, used = 0, None
        if code and code.strip():
            row = self._code(store_id, code, lock=redeem)
            discount = self._discount_for(row, subtotal)
            used = row
        net = subtotal - discount
        if tip_cents and not tips_enabled:
            raise HTTPException(status_code=422, detail="This café doesn't take tips")
        if tip_cents > net:
            raise HTTPException(status_code=422, detail="That tip is too large")
        if redeem and used is not None:
            used.uses += 1
        return QuoteOut(
            subtotal_cents=subtotal, discount_cents=discount,
            discount_code=used.code if used else None,
            tip_cents=tip_cents, total_cents=net + tip_cents,
        )

    def _code(self, store_id: UUID, raw: str, lock: bool = False) -> DiscountCode:
        query = select(DiscountCode).where(
            DiscountCode.store_id == store_id, DiscountCode.code == raw.strip().upper()
        )
        if lock:
            query = query.with_for_update().execution_options(populate_existing=True)
        row = self.db.scalar(query)
        # One message for "no such code", "off" and "expired" so codes cannot be probed.
        bad = HTTPException(status_code=422, detail="That code isn't valid")
        if row is None or not row.active:
            raise bad
        if row.expires_at and row.expires_at <= now_utc():
            raise bad
        if row.max_uses is not None and row.uses >= row.max_uses:
            raise HTTPException(status_code=422, detail="That code has been used up")
        return row

    @staticmethod
    def _discount_for(row: DiscountCode, subtotal: int) -> int:
        if subtotal < row.min_cents:
            raise HTTPException(status_code=422, detail=f"This code needs an order of at least {row.min_cents / 100:g}")
        off = subtotal * row.value // 100 if row.kind == "percent" else row.value
        return max(0, min(off, subtotal))

    # --- discount codes (staff) ----------------------------------------------------------------

    @staticmethod
    def _out(r: DiscountCode) -> DiscountOut:
        return DiscountOut(
            id=r.id, code=r.code, kind=r.kind, value=r.value, min_cents=r.min_cents,
            max_uses=r.max_uses, expires_at=r.expires_at, active=r.active, uses=r.uses,
            created_at=r.created_at,
        )

    def list_codes(self, store_id: UUID) -> DiscountList:
        rows = self.db.scalars(
            select(DiscountCode).where(DiscountCode.store_id == store_id).order_by(DiscountCode.created_at.desc())
        ).all()
        return DiscountList(items=[self._out(r) for r in rows])

    def create_code(self, store_id: UUID, body: DiscountBody) -> DiscountOut:
        code = body.code.strip().upper()
        if self.db.scalar(select(DiscountCode.id).where(DiscountCode.store_id == store_id, DiscountCode.code == code)):
            raise HTTPException(status_code=409, detail="You already have a code with that name")
        if len(self.db.scalars(select(DiscountCode.id).where(DiscountCode.store_id == store_id)).all()) >= 100:
            raise HTTPException(status_code=409, detail="Too many codes. Delete some first")
        row = DiscountCode(
            store_id=store_id, code=code, kind=body.kind, value=body.value, min_cents=body.min_cents,
            max_uses=body.max_uses, expires_at=body.expires_at, active=body.active,
        )
        self.db.add(row)
        self.db.commit()
        self.db.refresh(row)
        return self._out(row)

    def set_code_active(self, store_id: UUID, code_id: UUID, active: bool) -> DiscountOut:
        row = self.db.get(DiscountCode, code_id)
        if row is None or row.store_id != store_id:
            raise HTTPException(status_code=404, detail="Code not found")
        row.active = active
        self.db.commit()
        return self._out(row)

    def delete_code(self, store_id: UUID, code_id: UUID) -> None:
        row = self.db.get(DiscountCode, code_id)
        if row is None or row.store_id != store_id:
            raise HTTPException(status_code=404, detail="Code not found")
        self.db.delete(row)
        self.db.commit()

    def has_codes(self, store_id: UUID) -> bool:
        return self.db.scalar(
            select(DiscountCode.id).where(DiscountCode.store_id == store_id, DiscountCode.active.is_(True)).limit(1)
        ) is not None

    # --- pickup times --------------------------------------------------------------------------

    def slots(self, store: Store, settings) -> list[str]:
        """Pickup times left today, every 15 minutes, starting after the café's lead time."""
        if not settings.schedule_enabled:
            return []
        zone = ZoneInfo(store.timezone or "UTC")
        local = datetime.now(zone)
        earliest = local + timedelta(minutes=settings.schedule_lead_minutes)
        if earliest.date() != local.date():
            return []
        step = SLOT_MINUTES
        minutes = earliest.hour * 60 + earliest.minute
        if earliest.second or earliest.microsecond or minutes % step:
            minutes += step - minutes % step
        start = minutes
        end = 24 * 60
        if settings.hours_mode == "custom":
            o = int(settings.opens[:2]) * 60 + int(settings.opens[3:])
            c = int(settings.closes[:2]) * 60 + int(settings.closes[3:])
            if c < o and local.hour * 60 + local.minute < c:
                end = c
            else:
                start = max(start, ((o + step - 1) // step) * step)
                end = c if c >= o else 24 * 60
        return [f"{m // 60:02d}:{m % 60:02d}" for m in range(start, min(end, 24 * 60), step)][:48]

    def pickup(self, store: Store, settings, pickup_time: str | None) -> datetime | None:
        if not pickup_time:
            return None
        if pickup_time not in self.slots(store, settings):
            raise HTTPException(status_code=422, detail="That pickup time isn't available anymore. Pick another")
        zone = ZoneInfo(store.timezone or "UTC")
        day = datetime.now(zone).date()
        return datetime(day.year, day.month, day.day, int(pickup_time[:2]), int(pickup_time[3:]), tzinfo=zone)

    # --- accepting orders -----------------------------------------------------------------------

    def _phone_order(self, store_id: UUID, order_id: UUID) -> tuple[Order, MobileOrder]:
        order = self.db.get(Order, order_id, with_for_update=True, populate_existing=True)
        mo = self.db.get(MobileOrder, order_id, with_for_update=True, populate_existing=True)
        if order is None or order.store_id != store_id or mo is None:
            raise HTTPException(status_code=404, detail="Order not found")
        return order, mo

    def accept(self, store_id: UUID, order_id: UUID) -> None:
        order, mo = self._phone_order(store_id, order_id)
        if order.status in (OrderStatus.CANCELLED, OrderStatus.COLLECTED):
            raise HTTPException(status_code=409, detail="That order is already finished")
        if mo.accept_state != "awaiting":
            return  # already answered: nothing to do
        mo.accept_state = "accepted"
        self.db.commit()

    def prepare_decline(self, store_id: UUID, order_id: UUID, reason: str) -> Order:
        """Marks the order declined (not committed). The caller then cancels it, which commits."""
        order, mo = self._phone_order(store_id, order_id)
        if order.status != OrderStatus.PENDING or mo.accept_state != "awaiting":
            raise HTTPException(status_code=409, detail="That order has already moved on")
        mo.accept_state = "declined"
        mo.decline_reason = " ".join(reason.split())[:120]
        return order

    # --- refunds ---------------------------------------------------------------------------------

    def refund(self, store_id: UUID, order_id: UUID, actor_id: UUID, body: RefundBody) -> PhoneOrder:
        order, _ = self._phone_order(store_id, order_id)
        # Lock the row so two refunds at once cannot add up to more than the order.
        mo = self.db.scalar(select(MobileOrder).where(MobileOrder.order_id == order_id).with_for_update())
        left = mo.total_cents - mo.refunded_cents
        if left <= 0:
            raise HTTPException(status_code=409, detail="This order is already fully refunded")
        amount = left if body.full else body.amount_cents
        if amount is None:
            raise HTTPException(status_code=422, detail="Enter an amount, or refund it in full")
        if amount > left:
            raise HTTPException(status_code=422, detail=f"You can refund at most {left / 100:g} more on this order")
        self.db.add(OrderRefund(
            order_id=order_id, store_id=store_id, amount_cents=amount,
            reason=" ".join(body.reason.split())[:120], created_by=actor_id,
        ))
        from modules.loyalty.club import adjust_refund
        adjust_refund(self.db, mo, amount, actor_id)
        mo.refunded_cents += amount
        self.db.commit()
        return self.phone_orders(store_id, only=order_id).items[0]

    def phone_orders(self, store_id: UUID, days: int = 14, only: UUID | None = None) -> PhoneOrderList:
        from .services import MobileService  # the settings and menu currency live there

        query = (
            select(Order, MobileOrder)
            .join(MobileOrder, MobileOrder.order_id == Order.id)
            .where(Order.store_id == store_id)
            .order_by(Order.created_at.desc())
            .limit(150)
        )
        if only is not None:
            query = query.where(Order.id == only)
        else:
            query = query.where(Order.created_at >= now_utc() - timedelta(days=days))
        rows = self.db.execute(query).all()
        ids = [o.id for o, _ in rows]
        lines: dict = {}
        refunds: dict = {}
        if ids:
            for it in self.db.scalars(select(OrderItem).where(OrderItem.order_id.in_(ids))):
                lines.setdefault(it.order_id, []).append(LineOut(name=it.name + (" — " + it.customization if it.customization else ""), qty=it.qty))
            for r in self.db.scalars(
                select(OrderRefund).where(OrderRefund.order_id.in_(ids)).order_by(OrderRefund.created_at)
            ):
                refunds.setdefault(r.order_id, []).append(
                    RefundOut(id=r.id, amount_cents=r.amount_cents, reason=r.reason, created_at=r.created_at)
                )
        menu = MobileService(self.db).get_menu(store_id)
        return PhoneOrderList(
            currency=menu.currency,
            items=[
                PhoneOrder(
                    order_id=o.id, order_number=o.order_number, status=o.status.value, created_at=o.created_at,
                    customer_name=m.customer_name, phone=m.phone, phone_verified=m.phone_verified,
                    subtotal_cents=m.subtotal_cents or m.total_cents, discount_cents=m.discount_cents,
                    discount_code=m.discount_code, tip_cents=m.tip_cents, total_cents=m.total_cents,
                    refunded_cents=m.refunded_cents, accept_state=m.accept_state,
                    scheduled_for=m.scheduled_for, lines=lines.get(o.id, []), refunds=refunds.get(o.id, []),
                )
                for o, m in rows
            ],
        )

    # --- waiter calls ----------------------------------------------------------------------------

    def call_waiter(self, store_id: UUID, table_label: str, order_id: UUID | None = None, branch_id=None, bill=False) -> WaiterAck:
        from .services import MobileService

        from modules.billing import plans

        if not plans.has(self.db, store_id, "mobile_orders"):
            raise HTTPException(status_code=403, detail="Calling a waiter is off")
        settings = MobileService(self.db).get_settings(store_id)
        if not (settings.enabled and settings.waiter_enabled and settings.table_enabled):
            raise HTTPException(status_code=409, detail="Calling a waiter isn't available here")
        label = " ".join(table_label.split())
        if not label:
            raise HTTPException(status_code=422, detail="Enter your table")
        branch_id = MobileService(self.db).branch_for(store_id, branch_id)
        self.db.scalar(select(Store.id).where(Store.id == store_id).with_for_update())
        open_calls = self.db.scalars(
            select(WaiterCall).where(WaiterCall.branch_id == branch_id, WaiterCall.store_id == store_id, WaiterCall.resolved_at.is_(None)).with_for_update()
        ).all()
        if any(c.bill == bill and c.table_label.lower() == label.lower() for c in open_calls):
            return WaiterAck(already=True)
        if len(open_calls) >= MAX_OPEN_WAITER_CALLS:
            raise HTTPException(status_code=429, detail="Lots of tables are waiting. Please wave to a waiter")
        self.db.add(WaiterCall(bill=bill, branch_id=branch_id, store_id=store_id, table_label=label, order_id=order_id))
        self.db.commit()
        return WaiterAck(already=False)

    def open_calls(self, store_id: UUID) -> WaiterCallList:
        rows = self.db.execute(
            select(WaiterCall, Order.order_number)
            .outerjoin(Order, Order.id == WaiterCall.order_id)
            .where(WaiterCall.store_id == store_id, WaiterCall.resolved_at.is_(None))
            .order_by(WaiterCall.created_at)
        ).all()
        return WaiterCallList(
            items=[
                WaiterCallOut(bill=c.bill, branch_id=c.branch_id, id=c.id, table_label=c.table_label, created_at=c.created_at, order_number=n)
                for c, n in rows
            ]
        )

    def resolve_call(self, store_id: UUID, call_id: UUID, actor_id: UUID) -> None:
        row = self.db.get(WaiterCall, call_id)
        if row is None or row.store_id != store_id:
            raise HTTPException(status_code=404, detail="Call not found")
        if row.resolved_at is None:
            row.resolved_at = now_utc()
            row.resolved_by = actor_id
            self.db.commit()

    # --- phone check -------------------------------------------------------------------------------

    @staticmethod
    def _phone(raw: str) -> str:
        try:
            return normalize_phone(raw)
        except ValueError as err:
            raise HTTPException(status_code=422, detail=str(err)) from None

    @staticmethod
    def _hash(store_id: UUID, phone: str, code: str) -> str:
        return hmac.new(_key(), f"guest:{store_id}:{phone}:{code}".encode(), hashlib.sha256).hexdigest()

    @staticmethod
    def _sign(store_id: UUID, phone: str, exp: int) -> str:
        return hmac.new(_key(), f"guestphone:{store_id}:{phone}:{exp}".encode(), hashlib.sha256).hexdigest()

    def request_phone_code(self, store_id: UUID, raw_phone: str) -> None:
        from .services import MobileService
        from modules.auth.whatsapp import send_code

        settings = MobileService(self.db).get_settings(store_id)
        if not (settings.enabled and settings.verify_phone):
            raise HTTPException(status_code=409, detail="This café doesn't check phone numbers")
        phone = self._phone(raw_phone)
        now = now_utc()
        since = now - timedelta(minutes=PHONE_CODE_MINUTES)
        recent = self.db.scalars(
            select(PhoneCode.created_at).where(PhoneCode.phone == phone, PhoneCode.created_at > since)
        ).all()
        if len(recent) >= PHONE_MAX_SENDS or (recent and now - max(recent) < timedelta(seconds=PHONE_MIN_GAP_SECONDS)):
            raise HTTPException(status_code=429, detail="Too many codes. Wait a little")
        store_sends = self.db.scalar(
            select(func.count()).select_from(PhoneCode).where(PhoneCode.store_id == store_id, PhoneCode.created_at > since)
        ) or 0
        if store_sends >= STORE_MAX_SENDS:
            raise HTTPException(status_code=429, detail="Too many codes right now. Please try again later")
        code = f"{secrets.randbelow(1_000_000):06d}"
        self.db.add(PhoneCode(
            store_id=store_id, phone=phone, code_hash=self._hash(store_id, phone, code),
            expires_at=now + timedelta(minutes=PHONE_CODE_MINUTES),
        ))
        self.db.commit()
        send_code(phone, code)  # 503 when WhatsApp isn't set up in production

    def check_phone_code(self, store_id: UUID, raw_phone: str, code: str) -> PhoneToken:
        phone = self._phone(raw_phone)
        now = now_utc()
        wrong = HTTPException(status_code=401, detail="Wrong or expired code")
        row = self.db.scalar(
            select(PhoneCode)
            .where(PhoneCode.store_id == store_id, PhoneCode.phone == phone,
                   PhoneCode.used_at.is_(None), PhoneCode.expires_at > now)
            .order_by(PhoneCode.created_at.desc()).limit(1)
        )
        if row is None or row.attempts >= PHONE_MAX_TRIES:
            raise wrong
        row.attempts += 1
        if not hmac.compare_digest(row.code_hash, self._hash(store_id, phone, code.strip())):
            self.db.commit()
            raise wrong
        row.used_at = now
        self.db.commit()
        exp = int(time.time()) + TOKEN_MINUTES * 60
        return PhoneToken(phone=phone, token=f"{exp}.{self._sign(store_id, phone, exp)}")

    def phone_token_ok(self, store_id: UUID, phone: str, token: str | None) -> bool:
        try:
            exp_text, sig = (token or "").split(".", 1)
            exp = int(exp_text)
        except ValueError:
            return False
        return exp > time.time() and hmac.compare_digest(sig, self._sign(store_id, phone, exp))

    def resolve_phone(self, store_id: UUID, settings, raw: str | None, token: str | None) -> tuple[str | None, bool]:
        """(phone, verified) for an order. Required and proven when the café asks for it."""
        if not raw or not raw.strip():
            if settings.verify_phone:
                raise HTTPException(status_code=422, detail="Confirm your phone number to order")
            return None, False
        phone = self._phone(raw)
        ok = self.phone_token_ok(store_id, phone, token)
        if settings.verify_phone and not ok:
            raise HTTPException(status_code=422, detail="Confirm your phone number to order")
        return phone, ok

    # --- what sells --------------------------------------------------------------------------------

    _cache: dict[UUID, tuple[float, tuple[set[str], dict[str, list[str]]]]] = {}

    def popularity(self, store_id: UUID, menu_items: list) -> tuple[set[str], dict[str, list[str]]]:
        """(ids of best sellers, id -> ids often ordered together). Worked out from the last 30
        days of orders by item name, and cached for five minutes."""
        hit = self._cache.get(store_id)
        if hit and time.time() - hit[0] < 300:
            return hit[1]
        by_name = {i.name.strip().lower(): str(i.id) for i in menu_items}
        since = now_utc() - timedelta(days=30)
        units: Counter = Counter()
        together: dict[str, Counter] = {}
        rows = self.db.execute(
            select(OrderItem.order_id, OrderItem.name, OrderItem.qty)
            .join(Order, Order.id == OrderItem.order_id)
            .where(Order.store_id == store_id, Order.created_at >= since, Order.status != OrderStatus.CANCELLED)
            .limit(20000)
        ).all()
        baskets: dict = {}
        for oid, name, qty in rows:
            item_id = by_name.get(name.strip().lower())
            if item_id:
                units[item_id] += qty
                baskets.setdefault(oid, set()).add(item_id)
        for basket in baskets.values():
            for a in basket:
                for b in basket:
                    if a != b:
                        together.setdefault(a, Counter())[b] += 1
        best = {i for i, n in units.most_common(3) if n >= BEST_SELLER_MIN_UNITS}
        pairs = {
            a: [b for b, n in c.most_common(3) if n >= 2]
            for a, c in together.items()
            if any(n >= 2 for n in c.values())
        }
        self._cache[store_id] = (time.time(), (best, pairs))
        if len(self._cache) > 500:
            self._cache.clear()
        return best, pairs


def guest_ordering(db: Session, order: Order) -> dict:
    """What the guest's tracking page shows about a phone order's money, time and acceptance."""
    from database.schema import OrderDelivery

    from .services import MobileService

    mo = db.get(MobileOrder, order.id)
    if mo is None:
        return {}
    row = db.get(OrderDelivery, order.id)
    settings = MobileService(db).get_settings(order.store_id)
    table = row.table_label if row and row.mode == "table" else None
    active = order.status in (OrderStatus.PENDING, OrderStatus.PREPARING, OrderStatus.READY)
    return dict(
        accept_state=mo.accept_state,
        decline_reason=mo.decline_reason,
        scheduled_for=mo.scheduled_for,
        total_cents=mo.total_cents,
        refunded_cents=mo.refunded_cents,
        currency=MobileService(db).get_menu(order.store_id).currency,
        waiter_table=table if (table and active and settings.enabled and settings.waiter_enabled) else None,
    )
