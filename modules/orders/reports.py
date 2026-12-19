"""Manager reports by store-local order date. Money stays in integer minor units."""
from collections import Counter, defaultdict
from datetime import datetime, timedelta
from uuid import UUID
from zoneinfo import ZoneInfo

from fastapi import HTTPException
from sqlalchemy import and_, func, select

from database.schema import (
    Branch, LoyaltyStamp, MenuSettings, MobileOrder, Order, OrderDelivery, OrderItem,
    OrderRating, OrderStatus, QRCode, Store, UserRole,
)
from modules.auth.permissions import require_actor
from modules.billing import plans


def average(total, count):
    return round(total / count, 2) if count else None


class Totals:
    def __init__(self):
        self.values = dict(orders=0, collected=0, cancelled=0, priced=0, gross=0,
                           discounts=0, tips=0, refunds=0, refund_orders=0, net=0,
                           member_sales=0, member_orders=0, scanned=0, customers_coming=0)
        self.cards = Counter()
        self.samples = defaultdict(int)
        self.sums = defaultdict(float)

    def add(self, row, money, prep, pickup):
        v = self.values
        v["orders"] += 1
        v["cancelled"] += row.status == OrderStatus.CANCELLED
        v["scanned"] += row.scanned_at is not None
        v["customers_coming"] += row.customer_coming_at is not None
        for key, value in (("prep", prep), ("pickup", pickup), ("rating", row.stars)):
            if value is not None:
                self.samples[key] += 1
                self.sums[key] += value
        if row.status != OrderStatus.COLLECTED:
            return
        v["collected"] += 1
        if row.card_id:
            self.cards[row.card_id] += 1
            v["member_orders"] += 1
        if money:
            v["priced"] += 1
            v["refund_orders"] += money["refunds"] > 0
            for key, value in money.items():
                v[key] += value
            if row.card_id:
                v["member_sales"] += money["net"]

    def result(self):
        return dict(**self.values, members=len(self.cards),
                    repeat=sum(n >= 2 for n in self.cards.values()),
                    ratings=self.samples["rating"],
                    avg_rating=average(self.sums["rating"], self.samples["rating"]),
                    avg_prep_seconds=average(self.sums["prep"], self.samples["prep"]),
                    avg_pickup_seconds=average(self.sums["pickup"], self.samples["pickup"]))


def amounts(row):
    # Unpriced car notes and pager tickets must not depress the average.
    if not (row.subtotal_cents or row.total_cents or row.discount_cents):
        return None
    gross = row.subtotal_cents or (row.total_cents + row.discount_cents - row.tip_cents)
    # Match loyalty earning: a refund reduces merchandise first, then tips.
    return dict(gross=gross, discounts=row.discount_cents, refunds=row.refunded_cents,
                tips=row.tip_cents, net=max(0, row.total_cents - row.tip_cents - row.refunded_cents))


def elapsed(start, end):
    return round((end - start).total_seconds()) if start and end and end >= start else None


def report(db, store_id, actor_id, days=30, start=None, end=None, branch=None,
           channel=None, page=None, status=None, receipts=False):
    require_actor(db, store_id, actor_id, UserRole.MANAGER)
    plans.require(db, store_id, "analytics")
    store = db.get(Store, store_id)
    zone = ZoneInfo(store.timezone)
    today = datetime.now(zone).date()
    if (start is None) != (end is None):
        raise HTTPException(422, "Choose both dates")
    if start is None:
        end = today
        start = end - timedelta(days=days - 1)
    days = (end - start).days + 1
    if not 1 <= days <= 366 or end > today or start.year < 2000:
        raise HTTPException(422, "Choose up to 366 days through today")
    prior = start - timedelta(days=days)
    names = {str(i): name for i, name in db.execute(
        select(Branch.id, Branch.name).where(Branch.store_id == store_id).order_by(Branch.name)
    )}
    filters = [Order.store_id == store_id]
    if branch:
        if branch == "none":
            filters.append(Order.branch_id.is_(None))
        elif branch in names:
            filters.append(Order.branch_id == UUID(branch))
        else:
            raise HTTPException(404, "Branch not found")
    mode = func.coalesce(OrderDelivery.mode, "counter")
    delivery = and_(OrderDelivery.order_id == Order.id, OrderDelivery.store_id == store_id)
    if channel:
        filters.append(mode == channel)
    query = (
        select(Order.id, Order.order_date, Order.order_number, Order.status, Order.branch_id,
               Order.created_at, Order.ready_at, Order.completed_at, Order.customer_coming_at,
               QRCode.scanned_at, OrderRating.stars, LoyaltyStamp.card_id, mode.label("mode"),
               MobileOrder.total_cents, MobileOrder.subtotal_cents, MobileOrder.tip_cents,
               MobileOrder.discount_cents, MobileOrder.discount_code, MobileOrder.refunded_cents,
               MobileOrder.scheduled_for)
        .select_from(Order)
        .outerjoin(OrderDelivery, delivery)
        .outerjoin(MobileOrder, and_(MobileOrder.order_id == Order.id, MobileOrder.store_id == store_id))
        .outerjoin(QRCode, QRCode.order_id == Order.id)
        .outerjoin(OrderRating, OrderRating.order_id == Order.id)
        .outerjoin(LoyaltyStamp, and_(LoyaltyStamp.order_id == Order.id, LoyaltyStamp.confirmed_at.is_not(None)))
        .where(*filters, Order.order_date.between(start if page or receipts else prior, end))
    )
    if page or receipts:
        if status == "refunded":
            query = query.where(MobileOrder.refunded_cents > 0)
        elif status:
            query = query.where(Order.status == OrderStatus(status))
        query = query.order_by(Order.created_at.desc(), Order.id.desc())
        if receipts:
            return receipt_csv(db, query, zone, names)
        rows = db.execute(query.offset((page - 1) * 25).limit(26)).all()
        items = defaultdict(list)
        for oid, name, qty, unit, options in db.execute(select(
            OrderItem.order_id, OrderItem.name, OrderItem.qty, OrderItem.unit_cents, OrderItem.customization
        ).where(OrderItem.order_id.in_([r.id for r in rows[:25]]))):
            items[oid].append(dict(name=name, qty=qty, unit=unit, options=options))

        def clock(value):
            return value.astimezone(zone).strftime("%Y-%m-%d %H:%M") if value else None

        return dict(more=len(rows) > 25, rows=[
            dict(number=r.order_number, branch=names.get(str(r.branch_id)), mode=r.mode,
                 status=r.status.value, placed=clock(r.created_at), ready=clock(r.ready_at),
                 collected=clock(r.completed_at), money=amounts(r), code=r.discount_code,
                 items=items[r.id]) for r in rows[:25]
        ])

    current, previous = Totals(), Totals()
    daily = {start + timedelta(days=i): Totals() for i in range(days)}
    by_branch, channels, codes = defaultdict(Totals), defaultdict(Totals), defaultdict(Totals)
    heat, prep_sum, prep_n = Counter(), Counter(), Counter()
    for r in db.execute(query.execution_options(yield_per=500)):
        money = amounts(r)
        # Future pickup lead time is not kitchen preparation time.
        prep = None if r.scheduled_for else elapsed(r.created_at, r.ready_at)
        pickup = elapsed(r.ready_at, r.completed_at)
        if r.order_date < start:
            previous.add(r, money, prep, pickup)
            continue
        local = r.created_at.astimezone(zone)
        heat[local.weekday(), local.hour] += 1
        if prep is not None:
            prep_sum[local.hour] += prep
            prep_n[local.hour] += 1
        for bucket in (current, daily[r.order_date], by_branch[str(r.branch_id) if r.branch_id else "none"],
                       channels[r.mode]):
            bucket.add(r, money, prep, pickup)
        if r.discount_code and r.status == OrderStatus.COLLECTED:
            codes[r.discount_code].add(r, money, prep, pickup)

    # Separate query: joining line items into the receipt query multiplies discounts and tips.
    products = select(OrderItem.name, func.sum(OrderItem.qty),
                      func.sum(OrderItem.unit_cents * OrderItem.qty)).select_from(Order).join(
        OrderItem, OrderItem.order_id == Order.id)
    if channel:
        products = products.outerjoin(OrderDelivery, delivery)
    products = products.where(*filters, Order.order_date.between(start, end),
                              Order.status == OrderStatus.COLLECTED).group_by(OrderItem.name)
    currency = db.scalar(select(MenuSettings.currency).where(MenuSettings.store_id == store_id))
    return dict(
        store=store.name, timezone=store.timezone, currency=currency or "₺", today=today,
        start=start, end=end, prior=prior, prior_end=start - timedelta(days=1), days=days,
        **current.result(), previous=previous.result(),
        branches=names, by_branch={k: v.result() for k, v in by_branch.items()},
        channels={k: v.result() for k, v in channels.items()},
        codes={k: v.result() for k, v in codes.items()},
        products=[dict(name=name, qty=qty, gross=gross) for name, qty, gross in db.execute(products)],
        per_day=[dict(date=d, **v.result()) for d, v in daily.items()],
        per_hour=[dict(weekday=w, hour=h, orders=n) for (w, h), n in sorted(heat.items())],
        prep_by_hour=[dict(hour=h, avg_prep_seconds=average(prep_sum[h], prep_n[h])) for h in range(24)],
    )


def receipt_csv(db, query, zone, names):
    """Bounded export. Exclude customer identifiers, notes, tokens and loyalty codes."""
    import csv
    from io import StringIO
    from fastapi.responses import Response

    def cell(value):
        if value and value.lstrip().startswith(("=", "-", "+", "@")):
            return "'" + value
        return value

    def local(dt):
        return dt.astimezone(zone).isoformat(timespec="seconds") if dt else ""

    output = StringIO()
    writer = csv.writer(output)
    writer.writerow(["order_number", "branch", "fulfilment", "status", "placed", "ready",
                     "collected", "promo_code", "gross", "discount", "tip", "refund", "net_sales"])
    for n, r in enumerate(db.execute(query.limit(20001).execution_options(yield_per=500))):
        if n >= 20000:
            raise HTTPException(422, "Choose a shorter range for exports above 20,000 orders")
        money = amounts(r)
        values = [
            f"{money[key] / 100:.2f}" if money and (key != "net" or r.status == OrderStatus.COLLECTED) else ""
            for key in ("gross", "discounts", "tips", "refunds", "net")
        ]
        writer.writerow([r.order_number, cell(names.get(str(r.branch_id))), r.mode, r.status.value,
                         local(r.created_at), local(r.ready_at), local(r.completed_at),
                         cell(r.discount_code), *values])
    return Response(output.getvalue().encode("utf-8-sig"), media_type="text/csv",
                    headers={"Cache-Control": "private, no-store"})
