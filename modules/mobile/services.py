from datetime import datetime
from uuid import UUID
from zoneinfo import ZoneInfo

from fastapi import HTTPException
from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from sqlalchemy import func
from sqlalchemy.exc import IntegrityError

from database.schema import (
    Branch,
    MenuItem,
    MenuVisit,
    MenuPhoto,
    MobileOrder,
    OrderItem,
    MenuSettings,
    MobileOrderSettings,
    Order,
    OrderDelivery,
    OrderStatus,
    Store,
)

from modules.billing import plans
from .extras import ExtraService
from .schemas import (
    Catalog, BranchChoice,
    Extras,
    PLATE,
    DeliveryBody,
    DeliveryItem,
    DeliveryList,
    DeliveryState,
    CarOrder,
    CarPage,
    LineOut,
    Ordering,
    PlaceOrder,
    PlacedOrder,
    MenuBody,
    MenuItemBody,
    MenuResponse,
    MobileSettings,
    MobileSettingsResponse,
    PublicMenu,
    QuoteOut,
    normalize_plate,
)

ACTIVE = (OrderStatus.PENDING, OrderStatus.PREPARING, OrderStatus.READY)


class MobileService:
    def __init__(self, db: Session):
        self.db = db

    # --- settings -----------------------------------------------------------------------------

    def get_settings(self, store_id: UUID) -> MobileSettingsResponse:
        row = self.db.get(MobileOrderSettings, store_id)
        if row is None:
            return MobileSettingsResponse(
                store_id=store_id, enabled=False, collect_enabled=True, car_enabled=False,
                table_enabled=False, ask_counter=False, table_count=0, hours_mode="always", opens="08:00", closes="22:00",
                accept_mode="auto", tips_enabled=False, tip_options="5,10,15", schedule_enabled=False,
                schedule_lead_minutes=15, verify_phone=False, waiter_enabled=False,
            )
        return MobileSettingsResponse.model_validate(row, from_attributes=True)

    def save_settings(self, store_id: UUID, body: MobileSettings) -> MobileSettingsResponse:
        if body.enabled and body.verify_phone:
            from modules.auth.whatsapp import configured
            import os

            # Without WhatsApp no guest could get a code, and nobody could order.
            if not configured() and os.getenv("ALOCUP_ENV", "").lower() == "production":
                raise HTTPException(status_code=409, detail="Phone checks need WhatsApp, which isn't set up on this server yet")
        row = self.db.get(MobileOrderSettings, store_id)
        if row is None:
            row = MobileOrderSettings(store_id=store_id)
            self.db.add(row)
        for key, value in body.model_dump().items():
            setattr(row, key, value)
        row.updated_at = datetime.now(ZoneInfo("UTC"))
        self.db.commit()
        return self.get_settings(store_id)

    def _open_now(self, store_id: UUID, s: MobileSettingsResponse) -> bool:
        if s.paused_until and s.paused_until > datetime.now(ZoneInfo("UTC")):
            return False
        if s.hours_mode == "always":
            return True
        store = self.db.get(Store, store_id)
        now = datetime.now(ZoneInfo(store.timezone if store and store.timezone else "UTC")).strftime("%H:%M")
        if s.opens <= s.closes:
            return s.opens <= now < s.closes
        return now >= s.opens or now < s.closes  # past midnight

    # --- the customer's choice ----------------------------------------------------------------

    def state(self, order: Order) -> DeliveryState:
        s = self.get_settings(order.store_id)
        row = self.db.get(OrderDelivery, order.id)
        on = s.enabled and self._open_now(order.store_id, s)
        # An order the cashier typed has no mobile_orders row. Unless the café asks counter customers
        # too, they get no choice: they just collect.
        if not s.ask_counter and self.db.get(MobileOrder, order.id) is None:
            on = False
        return DeliveryState(
            available=on and (s.collect_enabled or s.car_enabled or s.table_enabled),
            collect=on and s.collect_enabled,
            car=on and s.car_enabled,
            table=on and s.table_enabled,
            mode=row.mode if row else None,
            car_plate=row.car_plate if row else None,
            car_note=row.car_note if row else None,
            car_color=row.car_color if row else None,
            car_model=row.car_model if row else None,
            table_label=row.table_label if row else None,
        )

    def choose(self, order: Order, body: DeliveryBody) -> DeliveryState:
        st = self.state(order)
        if order.status not in ACTIVE:
            raise HTTPException(status_code=409, detail="This order is already finished")
        if not getattr(st, body.mode):
            raise HTTPException(status_code=409, detail="The café doesn't offer that option right now")

        plate, note, label, color, model = self._clean(body)

        row = self.db.get(OrderDelivery, order.id)
        if row is None:
            row = OrderDelivery(order_id=order.id, store_id=order.store_id, mode=body.mode)
            self.db.add(row)
        row.mode, row.car_plate, row.car_note, row.table_label = body.mode, plate, note, label
        row.car_color, row.car_model = color, model
        row.updated_at = datetime.now(ZoneInfo("UTC"))
        self.db.commit()
        return self.state(order)

    @staticmethod
    def _clean(body):
        """Plate, note, table, colour and model, checked and tidied, for the way chosen."""
        plate = note = label = color = model = None
        if body.mode == "car":
            plate = normalize_plate(body.car_plate or "")
            if not PLATE.match(plate):
                raise HTTPException(status_code=422, detail="Enter a valid plate, like 34 ABC 123")
            note = " ".join((body.car_note or "").split()) or None
            color = (body.car_color or "").strip().lower() or None
            model = " ".join((body.car_model or "").split()) or None
        elif body.mode == "table":
            label = " ".join((body.table_label or "").split())
            if not label:
                raise HTTPException(status_code=422, detail="Enter your table")
        return plate, note, label, color, model

    def deliveries(self, store_id: UUID) -> DeliveryList:
        rows = self.db.scalars(
            select(OrderDelivery)
            .join(Order, Order.id == OrderDelivery.order_id)
            .where(OrderDelivery.store_id == store_id, Order.status.in_(ACTIVE))
        ).all()
        ids = [r.order_id for r in rows]
        mobile = {
            m.order_id: m
            for m in self.db.scalars(select(MobileOrder).where(MobileOrder.order_id.in_(ids)))
        } if ids else {}
        lines: dict = {}
        if ids:
            for it in self.db.scalars(select(OrderItem).where(OrderItem.order_id.in_(ids))):
                lines.setdefault(it.order_id, []).append(LineOut(name=it.name + (" — " + it.customization if it.customization else ""), qty=it.qty))
        out = []
        for r in rows:
            m = mobile.get(r.order_id)
            out.append(
                DeliveryItem(
                    order_id=r.order_id, mode=r.mode, car_plate=r.car_plate,
                    car_note=r.car_note, table_label=r.table_label,
                    car_color=r.car_color, car_model=r.car_model,
                    phone_order=m is not None,
                    customer_name=m.customer_name if m else "",
                    note=m.note if m else "",
                    total_cents=m.total_cents if m else 0,
                    subtotal_cents=(m.subtotal_cents or m.total_cents) if m else 0,
                    discount_cents=m.discount_cents if m else 0,
                    discount_code=m.discount_code if m else None,
                    tip_cents=m.tip_cents if m else 0,
                    refunded_cents=m.refunded_cents if m else 0,
                    scheduled_for=m.scheduled_for if m else None,
                    accept_state=m.accept_state if m else "accepted",
                    phone=m.phone if m else None,
                    phone_verified=m.phone_verified if m else False,
                    lines=lines.get(r.order_id, []),
                )
            )
        return DeliveryList(items=out)

    # --- menu ---------------------------------------------------------------------------------

    def _items(self, store_id: UUID) -> list[MenuItemBody]:
        rows = self.db.scalars(
            select(MenuItem).where(MenuItem.store_id == store_id).order_by(MenuItem.position)
        ).all()
        with_photo = set(self.db.scalars(select(MenuPhoto.item_id).where(MenuPhoto.store_id == store_id)))
        return [
            MenuItemBody(
                id=r.id, catalog=r.catalog, category=r.category, name=r.name, description=r.description,
                price_cents=r.price_cents, available=r.available, has_photo=r.id in with_photo,
            )
            for r in rows
        ]

    def visit(self, sid, visitor):
        from sqlalchemy.dialects.postgresql import insert
        settings = self.db.get(MenuSettings, sid)
        if not settings or not settings.enabled:
            raise HTTPException(404, "Menu unavailable")
        today = datetime.now(ZoneInfo(self.db.get(Store, sid).timezone)).date()
        self.db.execute(delete(MenuVisit).where(MenuVisit.store_id == sid, MenuVisit.day < today))
        self.db.execute(insert(MenuVisit).values(
            store_id=sid, day=today, visitor=visitor).on_conflict_do_nothing())
        self.db.commit()

    def get_menu(self, store_id: UUID) -> MenuResponse:
        s = self.db.get(MenuSettings, store_id)
        return MenuResponse(
            store_id=store_id,
            enabled=bool(s and s.enabled),
            currency=s.currency if s else "₺",
            note=s.note if s else "",
            items=self._items(store_id),
        )

    def save_menu(self, store_id: UUID, body: MenuBody) -> MenuResponse:
        s = self.db.get(MenuSettings, store_id)
        if s is None:
            s = MenuSettings(store_id=store_id)
            self.db.add(s)
        s.enabled, s.currency, s.note = body.enabled, body.currency.strip() or "₺", body.note.strip()
        # A dashboard tab opened before this release must not silently erase options.
        missing = [i.id for i in body.items if i.id and "catalog" not in i.model_fields_set]
        if missing and any(Catalog.model_validate(r.catalog) != Catalog()
                           for r in self.db.scalars(select(MenuItem).where(
                               MenuItem.store_id == store_id, MenuItem.id.in_(missing)))):
            raise HTTPException(409, "Refresh the dashboard to edit this menu")
        # The list is saved as sent: same order, same ids where the row already existed.
        self.db.execute(delete(MenuItem).where(MenuItem.store_id == store_id))
        for position, it in enumerate(body.items):
            self.db.add(
                MenuItem(
                    **({"id": it.id} if it.id else {}),
                    store_id=store_id,
                    category=" ".join(it.category.split()),
                    name=" ".join(it.name.split()),
                    description=" ".join(it.description.split()),
                    price_cents=it.price_cents,
                    available=it.available, catalog=it.catalog.model_dump(mode="json"),
                    position=position,
                )
            )
        self.db.flush()
        # Photos of items that were removed from the menu go with them.
        keep = [it.id for it in body.items if it.id]
        self.db.execute(
            delete(MenuPhoto).where(MenuPhoto.store_id == store_id, MenuPhoto.item_id.not_in(keep))
            if keep
            else delete(MenuPhoto).where(MenuPhoto.store_id == store_id)
        )
        self.db.commit()
        return self.get_menu(store_id)

    # --- photos ---------------------------------------------------------------------------------

    def put_photo(self, store_id: UUID, item_id: UUID, data: bytes) -> MenuResponse:
        from modules.stores.services import sniff_image

        item = self.db.get(MenuItem, item_id)
        if item is None or item.store_id != store_id:
            raise HTTPException(status_code=404, detail="Item not found. Save the menu first.")
        if len(data) > 1024 * 1024:
            raise HTTPException(status_code=413, detail="Photo is larger than 1 MB")
        kind = sniff_image(data)
        if kind is None:
            raise HTTPException(status_code=415, detail="Use a PNG, JPEG or WebP image")
        row = self.db.get(MenuPhoto, item_id)
        if row is None:
            row = MenuPhoto(item_id=item_id, store_id=store_id, content_type=kind, data=data)
            self.db.add(row)
        row.content_type, row.data = kind, data
        row.updated_at = datetime.now(ZoneInfo("UTC"))
        self.db.commit()
        return self.get_menu(store_id)

    def delete_photo(self, store_id: UUID, item_id: UUID) -> MenuResponse:
        row = self.db.get(MenuPhoto, item_id)
        if row is not None and row.store_id == store_id:
            self.db.delete(row)
            self.db.commit()
        return self.get_menu(store_id)

    def get_photo(self, store_id: UUID, item_id: UUID) -> MenuPhoto:
        row = self.db.get(MenuPhoto, item_id)
        if row is None or row.store_id != store_id:
            raise HTTPException(status_code=404, detail="No photo")
        return row

    def public_menu(self, store_id: UUID) -> PublicMenu:
        store = self.db.get(Store, store_id)
        if store is None:
            raise HTTPException(status_code=404, detail="Not found")
        menu = self.get_menu(store_id)
        s = self.get_settings(store_id)
        # The plan decides what guests can use; saved settings stay as they are.
        on = menu.enabled and s.enabled and self._open_now(store_id, s) and plans.has(self.db, store_id, "mobile_orders")
        extra = ExtraService(self.db)
        items = menu.items if menu.enabled else []
        extras = Extras()
        if items:
            rows = self.db.scalars(select(MenuItem).where(MenuItem.store_id == store_id)).all()
            best, pairs = extra.popularity(store_id, rows)
            for it in items:
                it.best_seller = str(it.id) in best
            extras = Extras(
                pairs=pairs if on else {},
            )
        if on:
            extras.tips = [int(p) for p in s.tip_options.split(",")] if s.tips_enabled else []
            extras.slots = extra.slots(store, s)
            extras.verify_phone = s.verify_phone
            extras.waiter = s.waiter_enabled and s.table_enabled
            extras.codes = extra.has_codes(store_id)
            extras.manual_accept = s.accept_mode == "manual"
        return PublicMenu(
            paused_until=s.paused_until if s.paused_until and s.paused_until > datetime.now(ZoneInfo("UTC")) else None,
            branches=[BranchChoice(id=b.id, name=b.name) for b in self.branches(store_id)] if on else [],
            extras=extras,
            ordering=Ordering(
                available=on and (s.collect_enabled or s.car_enabled or s.table_enabled),
                collect=on and s.collect_enabled,
                car=on and s.car_enabled,
                table=on and s.table_enabled,
            ),
            store_name=store.name,
            enabled=menu.enabled,
            currency=menu.currency,
            note=menu.note,
            items=items,
        )

    # --- ordering from the menu -----------------------------------------------------------------

    def branches(self, sid):
        return self.db.scalars(select(Branch).where(
            Branch.store_id == sid, Branch.is_active.is_(True)
        ).order_by(Branch.name)).all()

    def branch_for(self, sid, requested):
        active = self.branches(sid)
        if requested is None and len(active) == 1:
            return active[0].id
        if requested is None and not active and not self.db.scalar(select(Branch.id).where(Branch.store_id == sid)):
            return None
        if requested not in {b.id for b in active}:
            raise HTTPException(422, "Choose an active branch")
        return requested

    def _new_phone_order(self, store: Store, branch_id=None) -> Order:
        from modules.orders.schemas import OrderCreate
        from modules.orders.services import OrderService

        branch_id = self.branch_for(store.id, branch_id)
        self.db.scalar(select(Store.id).where(Store.id == store.id).with_for_update())
        today = datetime.now(ZoneInfo(store.timezone)).date()
        top = self.db.scalar(select(func.max(Order.order_number)).where(
            Order.store_id == store.id, Order.order_date == today
        )) or 0
        return OrderService(self.db).create_order(OrderCreate(
            store_id=store.id, branch_id=branch_id, order_number=max(top, 1000) + 1
        ), commit=False)

    def car_page(self, store_id: UUID) -> CarPage:
        store = self.db.get(Store, store_id)
        if store is None:
            raise HTTPException(status_code=404, detail="Not found")
        s = self.get_settings(store_id)
        menu = self.db.get(MenuSettings, store_id)
        return CarPage(
            verify_phone=s.verify_phone,
            store_name=store.name,
            available=s.enabled and s.car_enabled and self._open_now(store_id, s) and plans.has(self.db, store_id, "mobile_orders"),
            menu_url_enabled=bool(menu and menu.enabled),
        )

    def car_order(self, store_id: UUID, body: CarOrder) -> PlacedOrder:
        if not plans.has(self.db, store_id, "mobile_orders"):
            raise HTTPException(status_code=403, detail="Ordering from the phone is off")
        from modules.qr.services import QRService

        store = self.db.get(Store, store_id)
        if store is None:
            raise HTTPException(status_code=404, detail="Not found")
        if not self.car_page(store_id).available:
            raise HTTPException(status_code=409, detail="The café isn't serving to cars right now")
        settings = self.get_settings(store_id)
        if settings.verify_phone:
            raise HTTPException(409, "Please use the menu to confirm your phone number")
        what = " ".join(body.what.split())
        plate, note, _, color, model = self._clean(
            type("B", (), {"mode": "car", "car_plate": body.car_plate, "car_note": body.car_note,
                           "car_color": body.car_color, "table_label": None, "car_model": body.car_model})()
        )

        if body.order_number is not None:
            today = datetime.now(ZoneInfo(store.timezone)).date()
            query = select(Order).where(
                Order.store_id == store_id, Order.order_date == today,
                Order.order_number == body.order_number, Order.status.in_(ACTIVE),
            )
            if body.branch_id is not None:
                query = query.where(Order.branch_id == body.branch_id)
            found = self.db.scalars(query.order_by(Order.created_at.desc())).all()
            if not found:
                raise HTTPException(status_code=404, detail="We can't find that order number today")
            branch_ids = {o.branch_id for o in found}
            if len(branch_ids) > 1:
                # The same number is waiting in more than one branch: ask which.
                from database.schema import Branch

                names = [
                    {"id": str(b.id), "name": b.name}
                    for b in self.db.scalars(select(Branch).where(Branch.id.in_([i for i in branch_ids if i])))
                ]
                raise HTTPException(status_code=409, detail={"code": "which_branch", "branches": names})
            order = found[0]
        else:
            if not what:
                raise HTTPException(status_code=422, detail="Tell us what you'd like")
            branches = self.branches(store_id)
            if not body.branch_id and len(branches) > 1:
                raise HTTPException(409, {"code": "which_branch", "branches": [
                    {"id": str(b.id), "name": b.name} for b in branches]})
            order = self._new_phone_order(store, body.branch_id)

        m = self.db.get(MobileOrder, order.id)
        if m is None:
            m = MobileOrder(order_id=order.id, store_id=store_id, customer_name="", note="", total_cents=0)
            if body.order_number is None and settings.accept_mode == "manual":
                m.accept_state = "awaiting"
            self.db.add(m)
        if what:
            m.note = what
        if body.customer_name.strip():
            m.customer_name = " ".join(body.customer_name.split())
        row = self.db.get(OrderDelivery, order.id)
        if row is None:
            row = OrderDelivery(order_id=order.id, store_id=store_id, mode="car")
            self.db.add(row)
        row.mode, row.car_plate, row.car_note, row.table_label = "car", plate, note, None
        row.car_color, row.car_model = color, model
        row.updated_at = datetime.now(ZoneInfo("UTC"))
        self.db.commit()
        qr = QRService(self.db).create_or_get(order.id)
        return PlacedOrder(
            token=qr.tracking_url.rstrip("/").split("/")[-1],
            order_number=order.order_number,
            total_cents=m.total_cents,
        )

    def _cart(self, sid, lines, lock=False):
        ids = {line.item_id for line in lines}
        query = select(MenuItem).where(MenuItem.store_id == sid, MenuItem.id.in_(ids))
        if lock:
            query = query.with_for_update(read=True).execution_options(populate_existing=True)
        items = {i.id: i for i in self.db.scalars(query)}
        result, counts = [], {}
        for line in lines:
            item = items.get(line.item_id)
            if not item or not item.available:
                raise HTTPException(409, "An item is no longer available")
            counts[item.id] = counts.get(item.id, 0) + line.qty
            if counts[item.id] > 20:
                raise HTTPException(422, "Too many of one item")
            selected = set(line.choices)
            if len(selected) != len(line.choices):
                raise HTTPException(422, "Duplicate option")
            unit, labels = item.price_cents, []
            for group in Catalog.model_validate(item.catalog).groups:
                picks = [c for c in group.choices if c.id in selected]
                if (group.required and not picks) or (not group.multiple and len(picks) > 1):
                    raise HTTPException(422, f"Check your selection for {group.name}")
                for c in picks:
                    if not c.available:
                        raise HTTPException(409, f"{c.name} is sold out")
                    selected.remove(c.id)
                    unit += c.cents
                if picks:
                    labels.append(group.name + ": " + ", ".join(c.name for c in picks))
            if selected:
                raise HTTPException(409, "Menu options changed. Refresh the menu.")
            result.append(OrderItem(name=item.name, qty=line.qty, unit_cents=unit,
                                    customization=" · ".join(labels)))
        if sum(i.qty * i.unit_cents for i in result) > 1000000000:
            raise HTTPException(422, "Cart total too high")
        return result

    def quote(self, store_id: UUID, body) -> "QuoteOut":
        if not plans.has(self.db, store_id, "mobile_orders"):
            raise HTTPException(403, "Ordering from the phone is off")
        return ExtraService(self.db).price(
            store_id, self._cart(store_id, body.lines), body.discount_code, body.tip_cents,
            self.get_settings(store_id).tips_enabled
        )

    def place_order(self, store_id: UUID, body: PlaceOrder) -> PlacedOrder:
        if not plans.has(self.db, store_id, "mobile_orders"):
            raise HTTPException(status_code=403, detail="Ordering from the phone is off")
        # Imported here: the order and QR modules import this package's neighbours.
        from modules.orders.schemas import OrderCreate
        from modules.orders.services import OrderService
        from modules.qr.services import QRService

        store = self.db.get(Store, store_id)
        if store is None:
            raise HTTPException(status_code=404, detail="Not found")
        public = self.public_menu(store_id)
        if not public.ordering.available or not getattr(public.ordering, body.mode):
            raise HTTPException(status_code=409, detail="The café isn't taking phone orders right now")

        lines = self._cart(store_id, body.lines, lock=True)
        plate, note, label, color, model = self._clean(body)

        settings = self.get_settings(store_id)
        extra = ExtraService(self.db)
        phone, verified = extra.resolve_phone(store_id, settings, body.phone, body.phone_token)
        due = extra.pickup(store, settings, body.pickup_time)
        # Counts the discount code's use too, so it is checked and spent in one step.
        quote = extra.price(
            store_id, lines, body.discount_code, body.tip_cents, settings.tips_enabled, redeem=True
        )
        if body.expected_total is not None and body.expected_total != quote.total_cents:
            self.db.rollback()
            raise HTTPException(409, "Price changed. Refresh your menu before ordering.")
        awaiting = settings.accept_mode == "manual"

        order = self._new_phone_order(store, body.branch_id)

        self.db.add(
            MobileOrder(
                order_id=order.id, store_id=store_id,
                customer_name=" ".join(body.customer_name.split()),
                note=" ".join(body.note.split()), total_cents=quote.total_cents,
                subtotal_cents=quote.subtotal_cents, discount_cents=quote.discount_cents,
                discount_code=quote.discount_code, tip_cents=quote.tip_cents,
                scheduled_for=due, accept_state="awaiting" if awaiting else "accepted",
                phone=phone, phone_verified=verified,
            )
        )
        for line in lines:
            line.order_id = order.id
            self.db.add(line)
        self.db.add(
            OrderDelivery(
                order_id=order.id, store_id=store_id, mode=body.mode,
                car_plate=plate, car_note=note, table_label=label,
                car_color=color, car_model=model,
            )
        )
        self.db.flush()
        qr = QRService(self.db).create_or_get(order.id)
        return PlacedOrder(
            token=qr.tracking_url.rstrip("/").split("/")[-1], order_number=order.order_number,
            total_cents=quote.total_cents, subtotal_cents=quote.subtotal_cents,
            discount_cents=quote.discount_cents, tip_cents=quote.tip_cents, awaiting=awaiting,
        )
