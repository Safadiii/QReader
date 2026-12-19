"""Phone ordering extras: discounts, tips, pickup times, accepting, refunds, waiter calls, phone check.

Run with PAGER_TEST_DATABASE_URL pointing at a local PostgreSQL database named pager_test.
Each run gets an isolated schema.
"""
import os
import secrets
import unittest
from datetime import datetime, timedelta, timezone
from unittest.mock import patch
from zoneinfo import ZoneInfo

from fastapi import HTTPException
from sqlalchemy import create_engine
from sqlalchemy.engine import make_url
from sqlalchemy.orm import sessionmaker
from sqlalchemy.schema import CreateSchema, DropSchema

from database.schema import Base, MobileOrder, OrderStatus, Store, User, UserRole

URL = os.getenv("PAGER_TEST_DATABASE_URL")


@unittest.skipUnless(URL, "Requires isolated local PostgreSQL")
class Ordering(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        url = make_url(URL)
        if url.database != "pager_test" or url.host not in (None, "localhost", "127.0.0.1"):
            raise RuntimeError("Use a local database named pager_test")
        cls.schema = "test_" + secrets.token_hex(8)
        cls.engine = create_engine(url, connect_args={"options": "-csearch_path=" + cls.schema})
        with cls.engine.begin() as conn:
            conn.execute(CreateSchema(cls.schema))
            Base.metadata.create_all(conn)
        cls.factory = sessionmaker(bind=cls.engine, expire_on_commit=False, autoflush=False)
        cls.addClassCleanup(cls.clean)

    @classmethod
    def clean(cls):
        with cls.engine.begin() as conn:
            conn.execute(DropSchema(cls.schema, cascade=True))
        cls.engine.dispose()

    def setUp(self):
        self.enterContext(patch.dict(os.environ, DATABASE_URL=URL, TRACKING_BASE_URL="http://localhost:3000/track"))
        from modules.mobile.extras import ExtraService
        from modules.mobile.schemas import MenuBody, MenuItemBody, MobileSettings
        from modules.mobile.services import MobileService

        db = self.db = self.enterContext(self.factory())
        self.store = Store(name="Test Café", timezone="Europe/Istanbul", plan="pro", plan_comp=True)
        db.add(self.store)
        db.flush()
        self.manager = User(name="M", store_id=self.store.id, phone=secrets.token_hex(8),
                            role=UserRole.MANAGER, password_hash="unused")
        db.add(self.manager)
        db.commit()
        self.svc, self.extra = MobileService(db), ExtraService(db)
        self.MobileSettings = MobileSettings
        self.svc.save_menu(self.store.id, MenuBody(enabled=True, currency="₺", note="", items=[
            MenuItemBody(name="Latte", price_cents=10000, category="Coffee"),
            MenuItemBody(name="Cake", price_cents=5000, category="Food"),
            MenuItemBody(name="Water", price_cents=1000, category="Drinks", available=False),
        ]))
        self.items = {i.name: i for i in self.svc.get_menu(self.store.id).items}
        self.settings()

    def oid(self):
        """The most recent phone order of this test's café."""
        from sqlalchemy import select
        from database.schema import Order
        return self.db.scalar(
            select(MobileOrder.order_id).join(Order, Order.id == MobileOrder.order_id)
            .where(MobileOrder.store_id == self.store.id).order_by(Order.created_at.desc()).limit(1)
        )

    def number(self):
        """A phone number nobody else in the shared test schema used (codes are limited per number)."""
        return "+9053" + "".join(secrets.choice("0123456789") for _ in range(8))

    def settings(self, **over):
        base = dict(enabled=True, collect_enabled=True, car_enabled=False, table_enabled=True,
                    hours_mode="always", opens="08:00", closes="22:00")
        base.update(over)
        self.svc.save_settings(self.store.id, self.MobileSettings(**base))

    def code(self, **kw):
        from modules.mobile.schemas import DiscountBody
        body = dict(code="SAVE10", kind="percent", value=10)
        body.update(kw)
        return self.extra.create_code(self.store.id, DiscountBody(**body))

    def order(self, **kw):
        from modules.mobile.schemas import CartLine, PlaceOrder
        body = dict(mode="collect", lines=[CartLine(item_id=self.items["Latte"].id, qty=1)])
        body.update(kw)
        return self.svc.place_order(self.store.id, PlaceOrder(**body))

    def fail(self, status, **kw):
        with self.assertRaises(HTTPException) as err:
            self.order(**kw)
        self.db.rollback()
        self.assertEqual(err.exception.status_code, status, err.exception.detail)
        return err.exception.detail

    # --- money -------------------------------------------------------------------------------

    def test_percent_and_fixed_discounts_and_tip(self):
        self.code()
        self.code(code="FIVE", kind="fixed", value=2500)
        self.settings(tips_enabled=True)
        placed = self.order(discount_code=" save10 ", tip_cents=500)
        self.assertEqual((placed.subtotal_cents, placed.discount_cents, placed.tip_cents, placed.total_cents),
                         (10000, 1000, 500, 9500))
        mo = self.db.get(MobileOrder, self.oid())
        self.assertEqual((mo.discount_code, mo.tip_cents), ("SAVE10", 500))
        self.assertEqual(self.order(discount_code="FIVE").total_cents, 7500)
        # A fixed amount never goes below zero.
        from modules.mobile.schemas import CartLine
        cheap = [CartLine(item_id=self.items["Cake"].id, qty=1)]
        self.code(code="BIG", kind="fixed", value=999900)
        self.assertEqual(self.order(discount_code="BIG", lines=cheap).total_cents, 0)

    def test_code_rules(self):
        self.code(code="ONCE", max_uses=1)
        self.code(code="MIN", min_cents=20000)
        self.code(code="OLD", expires_at=datetime.now(timezone.utc) - timedelta(days=1))
        off = self.code(code="OFF")
        self.extra.set_code_active(self.store.id, off.id, False)
        self.assertEqual(self.order(discount_code="ONCE").discount_cents, 1000)
        self.assertIn("used up", self.fail(422, discount_code="ONCE"))
        self.assertIn("at least", self.fail(422, discount_code="MIN"))
        for bad in ("OLD", "OFF", "NOPE"):
            self.assertIn("isn't valid", self.fail(422, discount_code=bad))
        with self.assertRaises(HTTPException):
            self.code(code="once")  # same code, other case

    def test_tips_need_the_switch_and_cannot_exceed_the_order(self):
        self.assertIn("doesn't take tips", self.fail(422, tip_cents=100))
        self.settings(tips_enabled=True)
        self.assertIn("too large", self.fail(422, tip_cents=10001))
        self.assertEqual(self.order(tip_cents=10000).total_cents, 20000)

    def test_unavailable_items_and_prices_come_from_the_menu(self):
        from modules.mobile.schemas import CartLine
        self.fail(409, lines=[CartLine(item_id=self.items["Water"].id, qty=1)])
        quote = self.svc.quote(self.store.id, type("Q", (), dict(
            lines=[CartLine(item_id=self.items["Cake"].id, qty=3)], discount_code=None, tip_cents=0))())
        self.assertEqual(quote.total_cents, 15000)

    # --- pickup times ------------------------------------------------------------------------

    def test_scheduled_pickup(self):
        self.settings(schedule_enabled=True, schedule_lead_minutes=15)
        slots = self.extra.slots(self.store, self.svc.get_settings(self.store.id))
        local = datetime.now(ZoneInfo("Europe/Istanbul"))
        if not slots:  # the test ran in the last 15 minutes of the day
            self.skipTest("no slots left today")
        first = datetime.strptime(slots[0], "%H:%M")
        self.assertGreaterEqual(first.hour * 60 + first.minute, local.hour * 60 + local.minute + 15)
        self.assertTrue(all(int(s[3:]) % 15 == 0 for s in slots))
        placed = self.order(pickup_time=slots[0])
        row = self.db.get(MobileOrder, self.oid())
        self.assertEqual(row.scheduled_for.astimezone(ZoneInfo("Europe/Istanbul")).strftime("%H:%M"), slots[0])
        self.assertTrue(placed.order_number > 1000)
        self.assertIn("isn't available", self.fail(422, pickup_time="03:07"))
        self.settings(schedule_enabled=False)
        self.assertIn("isn't available", self.fail(422, pickup_time=slots[0]))

    def test_slots_follow_opening_hours(self):
        self.settings(schedule_enabled=True, hours_mode="custom", opens="00:00", closes="00:30")
        slots = self.extra.slots(self.store, self.svc.get_settings(self.store.id))
        self.assertTrue(all(s <= "00:15" for s in slots))

    # --- accepting ---------------------------------------------------------------------------

    def test_manual_accept_then_ready(self):
        from modules.orders.services import OrderService
        self.settings(accept_mode="manual")
        placed = self.order()
        self.assertTrue(placed.awaiting)
        oid = self.oid()
        with self.assertRaises(HTTPException) as err:
            OrderService(self.db).update_status(oid, OrderStatus.READY, self.store.id)
        self.assertEqual(err.exception.status_code, 409)
        self.extra.accept(self.store.id, oid)
        self.assertEqual(OrderService(self.db).update_status(oid, OrderStatus.READY, self.store.id).status, OrderStatus.READY)

    def test_decline_cancels_with_reason(self):
        from modules.orders.services import OrderService
        self.settings(accept_mode="manual")
        self.order()
        oid = self.oid()
        order = self.extra.prepare_decline(self.store.id, oid, "  Out of   milk ")
        self.assertEqual(OrderService(self.db).update_status(order.id, OrderStatus.CANCELLED, self.store.id).status,
                         OrderStatus.CANCELLED)
        mo = self.db.get(MobileOrder, oid)
        self.assertEqual((mo.accept_state, mo.decline_reason), ("declined", "Out of milk"))
        with self.assertRaises(HTTPException):
            self.extra.prepare_decline(self.store.id, oid, "again")

    def test_auto_accept_goes_straight_to_the_board(self):
        self.assertFalse(self.order().awaiting)

    # --- refunds -----------------------------------------------------------------------------

    def test_partial_then_full_refund(self):
        from modules.mobile.schemas import RefundBody
        placed = self.order()
        oid = self.oid()
        out = self.extra.refund(self.store.id, oid, self.manager.id, RefundBody(amount_cents=2500, reason="Cold"))
        self.assertEqual((out.refunded_cents, len(out.refunds)), (2500, 1))
        with self.assertRaises(HTTPException) as err:
            self.extra.refund(self.store.id, oid, self.manager.id, RefundBody(amount_cents=7501))
        self.assertEqual(err.exception.status_code, 422)
        out = self.extra.refund(self.store.id, oid, self.manager.id, RefundBody(full=True))
        self.assertEqual((out.refunded_cents, len(out.refunds)), (placed.total_cents, 2))
        with self.assertRaises(HTTPException) as err:
            self.extra.refund(self.store.id, oid, self.manager.id, RefundBody(full=True))
        self.assertEqual(err.exception.status_code, 409)
        with self.assertRaises(HTTPException):
            self.extra.refund(self.store.id, oid, self.manager.id, RefundBody())  # no amount

    def test_refund_of_another_stores_order_is_not_found(self):
        from modules.mobile.schemas import RefundBody
        self.order()
        oid = self.oid()
        with self.assertRaises(HTTPException) as err:
            self.extra.refund(__import__("uuid").uuid4(), oid, self.manager.id, RefundBody(full=True))
        self.assertEqual(err.exception.status_code, 404)

    def test_loyalty_earns_on_food_not_tip(self):
        self.settings(tips_enabled=True)
        self.order(tip_cents=500)
        mo = self.db.get(MobileOrder, self.oid())
        self.assertEqual(mo.total_cents - mo.tip_cents - mo.refunded_cents, 10000)

    # --- waiter ------------------------------------------------------------------------------

    def test_waiter_calls(self):
        self.assertEqual(self.extra.call_waiter.__name__, "call_waiter")
        with self.assertRaises(HTTPException):  # switched off
            self.extra.call_waiter(self.store.id, "5")
        self.settings(waiter_enabled=True)
        self.assertFalse(self.extra.call_waiter(self.store.id, " 5 ").already)
        self.assertTrue(self.extra.call_waiter(self.store.id, "5").already)
        self.assertFalse(self.extra.call_waiter(self.store.id, "6").already)
        calls = self.extra.open_calls(self.store.id).items
        self.assertEqual([c.table_label for c in calls], ["5", "6"])
        self.extra.resolve_call(self.store.id, calls[0].id, self.manager.id)
        self.assertEqual(len(self.extra.open_calls(self.store.id).items), 1)
        self.assertFalse(self.extra.call_waiter(self.store.id, "5").already)  # a new call after it was done
        self.settings(waiter_enabled=True, table_enabled=False)
        with self.assertRaises(HTTPException):
            self.extra.call_waiter(self.store.id, "7")

    # --- phone check -------------------------------------------------------------------------

    def test_phone_check(self):
        self.settings(verify_phone=True)
        sent = []
        mine = self.number()
        with patch("modules.auth.whatsapp.send_code", side_effect=lambda p, c: sent.append((p, c))):
            self.extra.request_phone_code(self.store.id, mine)
            with self.assertRaises(HTTPException) as slow:
                self.extra.request_phone_code(self.store.id, mine)
            self.assertEqual(slow.exception.status_code, 429)
        phone, code = sent[0]
        self.assertEqual(phone, mine)
        self.assertIn("Confirm your phone", self.fail(422))
        with self.assertRaises(HTTPException) as wrong:
            self.extra.check_phone_code(self.store.id, phone, "000000" if code != "000000" else "111111")
        self.assertEqual(wrong.exception.status_code, 401)
        proof = self.extra.check_phone_code(self.store.id, phone, code)
        with self.assertRaises(HTTPException):  # a code works once
            self.extra.check_phone_code(self.store.id, phone, code)
        self.assertIn("Confirm your phone", self.fail(422, phone=phone, phone_token="1.deadbeef"))
        self.order(phone=phone, phone_token=proof.token)
        mo = self.db.get(MobileOrder, self.oid())
        self.assertEqual((mo.phone, mo.phone_verified), (phone, True))
        # A proof for one number does not work for another.
        self.assertIn("Confirm your phone", self.fail(422, phone=self.number(), phone_token=proof.token))

    def test_phone_check_gives_up_after_five_wrong_tries(self):
        self.settings(verify_phone=True)
        sent = []
        with patch("modules.auth.whatsapp.send_code", side_effect=lambda p, c: sent.append((p, c))):
            self.extra.request_phone_code(self.store.id, self.number())
        phone, code = sent[0]
        bad = "000000" if code != "000000" else "111111"
        for _ in range(5):
            with self.assertRaises(HTTPException):
                self.extra.check_phone_code(self.store.id, phone, bad)
        with self.assertRaises(HTTPException):
            self.extra.check_phone_code(self.store.id, phone, code)

    def test_phone_is_optional_when_not_required(self):
        self.order()
        self.order(phone=self.number())
        with self.assertRaises(HTTPException):  # not a number
            self.order(phone="12")

    def test_cannot_ask_for_checks_without_whatsapp_in_production(self):
        with patch.dict(os.environ, {"ALOCUP_ENV": "production", "WHATSAPP_ACCESS_TOKEN": "",
                                     "WHATSAPP_PHONE_NUMBER_ID": ""}):
            with self.assertRaises(HTTPException) as err:
                self.settings(verify_phone=True)
        self.assertEqual(err.exception.status_code, 409)

    # --- what sells --------------------------------------------------------------------------

    def test_best_sellers_and_pairs(self):
        from modules.mobile.schemas import CartLine
        both = [CartLine(item_id=self.items["Latte"].id, qty=1), CartLine(item_id=self.items["Cake"].id, qty=1)]
        for _ in range(3):
            self.order(lines=both)
        ExtraSvc = type(self.extra)
        ExtraSvc._cache.clear()
        menu = self.svc.public_menu(self.store.id)
        flags = {i.name: i.best_seller for i in menu.items}
        self.assertTrue(flags["Latte"] and flags["Cake"] and not flags["Water"])
        latte, cake = str(self.items["Latte"].id), str(self.items["Cake"].id)
        self.assertEqual(menu.extras.pairs[latte], [cake])
        self.assertEqual(menu.extras.pairs[cake], [latte])

    def test_no_labels_without_enough_orders(self):
        self.order()
        type(self.extra)._cache.clear()
        self.assertFalse(any(i.best_seller for i in self.svc.public_menu(self.store.id).items))

    def test_extras_follow_settings(self):
        self.code()
        self.settings(tips_enabled=True, tip_options="15, 5,10", waiter_enabled=True, accept_mode="manual",
                      schedule_enabled=True, verify_phone=False)
        e = self.svc.public_menu(self.store.id).extras
        self.assertEqual(e.tips, [5, 10, 15])
        self.assertTrue(e.waiter and e.codes and e.manual_accept)
        self.settings()
        e = self.svc.public_menu(self.store.id).extras
        self.assertEqual((e.tips, e.slots, e.waiter, e.manual_accept), ([], [], False, False))



    def test_custom_drinks_quote_order_and_kitchen(self):
        from uuid import uuid4
        from modules.mobile.schemas import Catalog, Quote
        small, large, oat, shot, vanilla = [uuid4() for _ in range(5)]
        def opt(key, name, cents, available=True):
            return dict(id=key, name=name, cents=cents, available=available)
        menu = self.svc.get_menu(self.store.id)
        latte = menu.items[0]
        latte.price_cents = 15000
        latte.catalog = Catalog(en=dict(name="Iced latte"), allergens="Süt", groups=[
            dict(name="Boy", required=True, choices=[opt(small,"S",0), opt(large,"L",2500)]),
            dict(name="Ekstra", multiple=True, choices=[
                opt(oat,"Yulaf",3000), opt(shot,"Shot",2000), opt(vanilla,"Vanilya",1000,False)]),
        ])
        self.svc.save_menu(self.store.id, menu)
        self.assertEqual(self.svc.public_menu(self.store.id).items[0].catalog.en.name, "Iced latte")
        def drink(*choices):
            return dict(item_id=latte.id, qty=1, choices=choices)
        for choices, status in [((),422), ((small,large),422), ((large,large),422),
                                ((large,vanilla),409), ((large,uuid4()),409)]:
            self.fail(status, lines=[drink(*choices)])
        lines = [drink(large,oat,shot),drink(small)]
        self.assertEqual(self.svc.quote(self.store.id,Quote(lines=lines)).total_cents,37500)
        self.fail(409, lines=lines, expected_total=37000)
        self.assertEqual(self.order(lines=lines,expected_total=37500).total_cents,37500)
        names = [i.name for i in self.svc.deliveries(self.store.id).items[0].lines]
        self.assertEqual(len(names),2)
        self.assertTrue(any("Yulaf" in name and "Shot" in name for name in names))

    def test_branch_and_waiter_routing(self):
        from database.schema import Branch, Order
        from uuid import uuid4
        sid = self.store.id
        a,b = [Branch(store_id=sid,name=n,token=secrets.token_hex(12)) for n in ("A","B")]
        self.db.add_all([a,b])
        self.db.commit()
        self.fail(422)
        self.fail(422, branch_id=uuid4())
        self.order(branch_id=b.id)
        self.assertEqual(self.db.get(Order,self.oid()).branch_id,b.id)
        self.settings(waiter_enabled=True)
        for branch in [a,b]:
            self.assertFalse(self.extra.call_waiter(sid,"4",branch_id=branch.id).already)
        self.assertEqual({c.branch_id for c in self.extra.open_calls(sid).items},{a.id,b.id})
        b.is_active = False
        self.db.commit()
        self.fail(422,branch_id=b.id)
        self.order()
        self.assertEqual(self.db.get(Order,self.oid()).branch_id,a.id)

    def test_decline_restores_last_discount_use(self):
        from modules.orders.services import OrderService
        self.settings(accept_mode="manual")
        self.code(max_uses=1)
        self.order(discount_code="SAVE10")
        order = self.extra.prepare_decline(self.store.id,self.oid(),"Sold out")
        OrderService(self.db).update_status(order.id,OrderStatus.CANCELLED,self.store.id)
        self.assertEqual(self.order(discount_code="SAVE10").discount_cents,1000)

    def test_refund_uses_original_rates_and_refreshes_wallet(self):
        from types import SimpleNamespace
        from modules.loyalty import club
        from modules.mobile.schemas import RefundBody
        sid = self.store.id
        self.order()
        oid = self.oid()
        row,s = club.book(self.db,sid,True)
        s["config"].update(rate=2,cashback=5)
        club.save(self.db,row,s)
        club.earn(self.db,SimpleNamespace(store_id=sid,code="TEST1234"),oid)
        row,s = club.book(self.db,sid)
        s["config"].update(rate=0,cashback=0)
        club.save(self.db,row,s)
        self.db.commit()
        for body,expected in [(RefundBody(amount_cents=2500),(150,375)),(RefundBody(full=True),(0,0))]:
            self.extra.refund(sid,oid,self.manager.id,body)
            _,state = club.book(self.db,sid)
            p = state["people"]["TEST1234"]
            self.assertEqual((p["points"],p["credit"]),expected)

    def test_failed_checkout_does_not_consume_code_or_create_order(self):
        self.code(max_uses=1)
        with patch("modules.qr.services.QRService.create_or_get", side_effect=RuntimeError):
            with self.assertRaises(RuntimeError):
                self.order(discount_code="SAVE10")
        self.db.rollback()
        self.assertIsNone(self.oid())
        self.assertEqual(self.order(discount_code="SAVE10").discount_cents,1000)


    def test_rush_pause_keeps_catalog_and_resumes(self):
        self.settings(paused_until=datetime.now(timezone.utc)+timedelta(minutes=15))
        self.assertTrue(self.svc.public_menu(self.store.id).items)
        self.fail(409)
        self.settings(paused_until=datetime.now(timezone.utc)-timedelta(minutes=1))
        self.assertEqual(self.order().total_cents,10000)

    def test_daily_visits_and_bill_requests(self):
        from uuid import uuid4
        from modules.mobile.routes import get_menu
        sid, visitor = self.store.id, uuid4()
        for key in [visitor,visitor,uuid4()]:
            self.svc.visit(sid,key)
        self.assertEqual(get_menu(sid,self.manager.id,self.db).visitors_today,2)
        self.settings(waiter_enabled=True)
        self.extra.call_waiter(sid,"2")
        self.assertFalse(self.extra.call_waiter(sid,"2",bill=True).already)
        self.assertTrue(self.extra.call_waiter(sid,"2",bill=True).already)
        self.assertEqual({c.bill for c in self.extra.open_calls(sid).items},{True,False})

    def test_no_yesterday_slots_when_lead_time_crosses_midnight(self):
        self.settings(schedule_enabled=True)
        settings = self.svc.get_settings(self.store.id)
        with patch("modules.mobile.extras.datetime") as clock:
            clock.now.return_value = datetime(2026,12,19,23,55,tzinfo=ZoneInfo("Europe/Istanbul"))
            self.assertEqual(self.extra.slots(self.store,settings),[])

    def test_free_text_car_order_requires_manual_acceptance(self):
        from modules.mobile.schemas import CarOrder
        self.settings(car_enabled=True,accept_mode="manual")
        self.svc.car_order(self.store.id,CarOrder(car_plate="34 ABC 123",what="Latte"))
        self.assertEqual(self.db.get(MobileOrder,self.oid()).accept_state,"awaiting")


if __name__ == "__main__":
    unittest.main()
