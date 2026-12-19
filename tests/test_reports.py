"""Run against an isolated schema in a local pager_test database."""
import os
import secrets
import unittest
from datetime import datetime, timedelta
from uuid import uuid4
from zoneinfo import ZoneInfo

from fastapi import HTTPException
from sqlalchemy import create_engine
from sqlalchemy.engine import make_url
from sqlalchemy.orm import sessionmaker
from sqlalchemy.schema import CreateSchema, DropSchema

from database.schema import (Base, Branch, LoyaltyCard, LoyaltyStamp, MobileOrder, Order,
                             OrderDelivery, OrderItem, OrderRating, OrderStatus, Store, User, UserRole)

URL = os.getenv("PAGER_TEST_DATABASE_URL")


@unittest.skipUnless(URL, "Requires isolated local PostgreSQL")
class Reports(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        url = make_url(URL)
        if url.database != "pager_test" or url.host not in (None, "localhost", "127.0.0.1"):
            raise RuntimeError("Use local pager_test")
        schema = "test_" + secrets.token_hex(8)
        engine = create_engine(url, connect_args={"options": "-csearch_path=" + schema})
        cls.factory = sessionmaker(bind=engine, expire_on_commit=False)
        with engine.begin() as conn:
            conn.execute(CreateSchema(schema))
            Base.metadata.create_all(conn)

        def clean():
            with engine.begin() as conn:
                conn.execute(DropSchema(schema, cascade=True))
            engine.dispose()
        cls.addClassCleanup(clean)

    def setUp(self):
        self.db = self.enterContext(self.factory())
        self.store = Store(id=uuid4(), name="Test", timezone="Europe/Istanbul", plan="custom", plan_comp=True)
        self.db.add(self.store)
        self.db.flush()
        self.sid = self.store.id
        self.user = User(store_id=self.sid, name="M", phone=secrets.token_hex(7),
                         password_hash="test", role=UserRole.MANAGER)
        self.branch = Branch(store_id=self.sid, name="Moda", token=secrets.token_hex(10))
        self.card = LoyaltyCard(store_id=self.sid, owner_hash="owner", code="MEMBER01")
        self.db.add_all([self.user, self.branch, self.card])
        self.db.flush()
        self.at = datetime(2025, 1, 1, 0, 15, tzinfo=ZoneInfo(self.store.timezone))
        self.n = 0

    def data(self, **opts):
        from modules.orders.reports import report
        params = dict(start=self.at.date(), end=self.at.date())
        params.update(opts)
        return report(self.db, self.sid, self.user.id, **params)

    def add(self, offset=0, priced=True, status=OrderStatus.COLLECTED, refund=0, stamp=True,
            scheduled=False, assigned=True):
        self.n += 1
        at = self.at + timedelta(days=offset)
        oid = uuid4()
        self.db.add(Order(id=oid, store_id=self.sid, order_date=at.date(), order_number=self.n,
                          branch_id=self.branch.id if assigned else None, status=status, created_at=at,
                          ready_at=at+timedelta(minutes=4), completed_at=at+timedelta(minutes=5)))
        self.db.flush()
        if stamp:
            self.db.add(LoyaltyStamp(card_id=self.card.id, order_id=oid, confirmed_at=at))
        if priced:
            self.db.add(MobileOrder(order_id=oid, store_id=self.sid, subtotal_cents=20000,
                                    total_cents=19000, tip_cents=1000, discount_cents=2000,
                                    refunded_cents=refund, discount_code="CODE", phone="private-phone",
                                    scheduled_for=at if scheduled else None))
            self.db.add(OrderDelivery(order_id=oid, store_id=self.sid, mode="table", table_label="3"))
            self.db.add_all([OrderItem(order_id=oid, name="Latte", qty=2, unit_cents=7500),
                             OrderItem(order_id=oid, name="Cake", qty=1, unit_cents=5000)])
        self.db.flush()
        return oid

    def test_no_double_counting_and_no_unpriced_average(self):
        self.add(refund=4000)
        self.add(priced=False, assigned=False)
        self.add(status=OrderStatus.CANCELLED)
        self.add(status=OrderStatus.READY)
        r = self.data()
        self.assertEqual((r["orders"], r["priced"], r["collected"], r["cancelled"]), (4,1,2,1))
        self.assertEqual((r["gross"], r["net"], r["tips"], r["refunds"]), (20000,14000,1000,4000))
        self.assertEqual(r["codes"]["CODE"]["discounts"],2000)
        self.assertEqual((r["repeat"],r["members"],r["member_sales"]),(1,1,14000))
        self.assertEqual(sum(x["gross"] for x in r["products"]),20000)
        self.assertEqual(sum(x["qty"] for x in r["products"]),3)
        self.assertEqual(r["by_branch"]["none"]["priced"],0)

    def test_refunds_do_not_make_negative_sales(self):
        self.add(refund=19000, stamp=False)
        r = self.data()
        self.assertEqual((r["net"],r["members"],r["refund_orders"]),(0,0,1))

    def test_store_day_comparison_and_service(self):
        oid = self.add()
        self.db.add(OrderRating(order_id=oid, stars=4))
        self.add(offset=-1,priced=False)
        self.add(offset=-3)
        r = self.data(end=self.at.date()+timedelta(days=1))
        self.assertEqual((r["orders"],r["previous"]["orders"]), (1,1))
        self.assertEqual(r["per_day"][1]["orders"],0)
        self.assertEqual(r["per_hour"],[dict(weekday=2,hour=0,orders=1)])
        self.assertEqual((r["avg_prep_seconds"],r["avg_pickup_seconds"],r["avg_rating"]),(240,60,4))
        self.assertEqual(r["previous"]["net"],0)

    def test_filters_and_details(self):
        self.add(refund=100,scheduled=True)
        self.add(priced=False,assigned=False)
        self.assertEqual(self.data(branch="none")["orders"],1)
        r=self.data(channel="table",branch=str(self.branch.id))
        self.assertIsNone(r["avg_prep_seconds"])
        self.assertEqual(len(r["products"]),2)
        self.assertEqual(self.data(channel="counter")["products"],[])
        rows=self.data(page=1,status="refunded")["rows"]
        self.assertEqual(len(rows),1)
        self.assertNotIn("private-phone",str(rows))
        self.assertEqual(len(rows[0]["items"]),2)

    def test_order_export_respects_status_and_handles_text(self):
        import csv
        from io import StringIO
        self.branch.name = "=1+1"
        self.add(refund=1200)
        self.add(status=OrderStatus.PENDING)
        response = self.data(receipts=True, status="refunded")
        content = response.body.decode("utf-8-sig")
        rows = list(csv.DictReader(StringIO(content)))
        self.assertEqual(len(rows), 1)
        self.assertEqual(rows[0]["branch"], "'=1+1")
        self.assertEqual(rows[0]["net_sales"], "168.00")
        self.assertNotIn("private-phone", content)

    def test_pagination(self):
        for _ in range(26):
            self.add(priced=False,stamp=False)
        first=self.data(page=1)
        last=self.data(page=2)
        self.assertTrue(first["more"])
        self.assertFalse(last["more"])
        self.assertEqual(len({r["number"] for r in first["rows"]+last["rows"]}),26)

    def test_invalid_ranges_and_access(self):
        for values in (dict(end=None),dict(start=self.at.date()+timedelta(days=1)),
                       dict(start=self.at.date()-timedelta(days=366)),dict(branch=str(uuid4()))):
            with self.assertRaises(HTTPException):
                self.data(**values)
        self.user.role=UserRole.STAFF
        with self.assertRaises(HTTPException) as err:
            self.data()
        self.assertEqual(err.exception.status_code,403)
        self.user.role=UserRole.MANAGER
        self.store.plan="basic"
        with self.assertRaises(HTTPException) as err:
            self.data()
        self.assertEqual(err.exception.status_code,402)
