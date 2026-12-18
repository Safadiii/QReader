"""Run with PAGER_TEST_DATABASE_URL pointing at a local PostgreSQL test DB.
Each run gets an isolated schema and stubbed notification providers.
"""
import os
import secrets
import unittest
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone
from unittest.mock import patch

from fastapi import HTTPException
from sqlalchemy import create_engine, select
from sqlalchemy.engine import make_url
from sqlalchemy.orm import sessionmaker
from sqlalchemy.schema import CreateSchema, DropSchema

from database.schema import (Base, Branch, Notification, NotificationStatus, Order, OrderStatus,
                             PagerWhatsApp, Store, StoreSettings, User, UserRole)

URL = os.getenv("PAGER_TEST_DATABASE_URL")


@unittest.skipUnless(URL, "Requires isolated local PostgreSQL")
class Pager(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        url = make_url(URL)
        if url.database != "pager_test" or url.host not in (None, "localhost", "127.0.0.1"):
            raise RuntimeError("Use a local database named pager_test")
        if url.query.get("host") and not url.query["host"].startswith("/"):
            raise RuntimeError("Expected local Unix socket")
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
        self.enterContext(patch.dict(os.environ, DATABASE_URL=URL, PAGER_RETRY_SECONDS="60",
                                     PAGER_WA_TOKEN="", TRACKING_BASE_URL="http://localhost:3000/track"))
        from modules import pager
        from modules.notifications import services as pushes
        from modules.orders.services import OrderService
        from modules.qr.services import QRService
        from modules.notifications.providers import PushResult
        self.pager = pager
        self.enterContext(patch.object(pager, "SessionLocal", self.factory))
        self.enterContext(patch.object(pushes, "SessionLocal", self.factory))
        self.send = self.enterContext(patch.object(pushes.providers, "send_apns", return_value=PushResult(True)))
        self.send_web = self.enterContext(patch.object(pushes.providers, "send_web_push", return_value=PushResult(True)))
        self.http = self.enterContext(patch.object(pager.httpx, "post"))
        db = self.db = self.enterContext(self.factory())
        self.service, self.qr = OrderService(db), QRService(db)
        self.store = Store(name="Local Café", timezone="Europe/Istanbul")
        db.add(self.store)
        db.flush()
        self.branch = Branch(name="Local", store_id=self.store.id, mode="queue", token=secrets.token_hex(16))
        db.add_all([self.branch, StoreSettings(store_id=self.store.id, default_language="tr", ask_rating=True)])
        db.commit()

    def ticket(self, num=1, push=False, scan=True):
        from modules.orders.schemas import OrderCreate
        from modules.notifications.schemas import ApnsSubscription
        o = self.service.create_order(OrderCreate(store_id=self.store.id, branch_id=self.branch.id, order_number=num))
        token = self.qr.create_or_get(o.id).tracking_url.split("/")[-1]
        if scan:
            self.qr.scan(token)
        if push:
            self.pager.NotificationService(self.db).subscribe(token, ApnsSubscription(
                provider="apns", device_token="ab"*32, environment="sandbox"))
        return o, token

    def test_club_import_credit_and_gifts(self):
        from modules.loyalty.club import Action, club
        from modules.loyalty.services import LoyaltyService
        from database.schema import LoyaltyCard
        self.store.plan = "custom"
        actor = User(name="Manager",store_id=self.store.id,phone=secrets.token_hex(8),
                     role=UserRole.MANAGER,password_hash="unused")
        self.db.add(actor)
        self.db.commit()
        def call(action, **kw):
            try:
                return club(self.store.id, actor.id, Action(action=action, id=secrets.token_hex(12),
                            code="DEMO1234", **kw), self.db)
            except HTTPException:
                self.db.rollback()
                raise
        csv = "code,name,stamps,points\nDEMO1234,Ece,6,200"
        self.assertEqual(call("check",csv=csv)["members"], [])
        with self.assertRaises(HTTPException) as denied:
            call("issue",amount=1000)
        self.assertEqual(denied.exception.status_code,403)
        actor.role=UserRole.OWNER
        self.db.commit()
        self.assertEqual(call("import",csv=csv)["members"][0]["stamps"], 6)
        with self.assertRaises(HTTPException):
            call("import",csv=csv)
        card = self.db.scalar(select(LoyaltyCard).where(LoyaltyCard.store_id==self.store.id))
        self.assertEqual(LoyaltyService(self.db)._counts(card.id)[0], 6)
        call("config", rate=1, cashback=5, rewards=[("Tea",100),("Coffee",200),("Cake",400)])
        result = call("sale",amount=15000,label="R1")["members"][0]
        self.assertEqual((result["points"],result["credit"]), (350,750))
        with self.assertRaises(HTTPException):
            call("sale",amount=15000,label="R1")
        call("redeem",amount=1,label="Coffee/200")
        with self.assertRaises(HTTPException):
            call("redeem",amount=1,label="Coffee/200")
        token = call("issue",amount=10000)["gift"]
        self.assertEqual(call("claim",label=token)["members"][0]["credit"],10750)
        with self.assertRaises(HTTPException):
            call("claim",label=token)
        from modules.loyalty.club import member_page, Guest
        from modules.loyalty.services import owner_hash
        device=secrets.token_hex(24)
        card.owner_hash=owner_hash(self.store.id,device)
        self.db.commit()
        with self.assertRaises(HTTPException):
            call("credit",amount=10750)
        approval=member_page(self.store.id,Guest(device=device,approve=500),self.db)["approval"]
        with self.assertRaises(HTTPException):
            call("credit",amount=501,approval=approval)
        with self.assertRaises(HTTPException):
            call("credit",amount=500,approval="999999" if approval!="999999" else "111111")
        self.assertEqual(call("credit",amount=500,approval=approval)["members"][0]["credit"],10250)
        with self.assertRaises(HTTPException):
            call("credit",amount=500,approval=approval)
        key = call("comp", label="Tea")["members"][0]["perks"][0]["id"]
        call("use",label=key)
        with self.assertRaises(HTTPException):
            call("use",label=key)
        self.assertEqual(call("campaign",kind="all",label="Hello")["inbox"],[])

    def test_two_counters_share_one_approval(self):
        from modules.loyalty.club import Action, Guest, club, member_page, person, book
        from modules.loyalty.services import owner_hash
        from database.schema import LoyaltyCard, OpeningStamps, LoyaltyEntry
        self.store.plan = "custom"
        sid = self.store.id
        device = secrets.token_hex(24)
        card = LoyaltyCard(store_id=sid,code="DEMO0001",owner_hash=owner_hash(sid,device))
        actor = User(name="Counter",store_id=sid,phone=secrets.token_hex(8),
                     role=UserRole.MANAGER,password_hash="unused")
        self.db.add_all([actor,card])
        self.db.flush()
        self.db.add(OpeningStamps(card_id=card.id,amount=0))
        row,state=book(self.db,sid,True)
        person(state,card.code)["credit"]=2000
        row.data=state
        self.db.commit()
        approval = member_page(sid,Guest(device=device,approve=500),self.db)["approval"]
        aid, code = actor.id, card.code
        def spend(i):
            with self.factory() as db:
                try:
                    club(sid,aid,Action(id=str(i),action="credit",code=code,amount=500,approval=approval),db)
                    return 200
                except HTTPException as exc:
                    return exc.status_code
        with ThreadPoolExecutor(max_workers=2) as pool:
            self.assertEqual(sorted(pool.map(spend,[1,2])),[200,409])
        self.assertEqual(member_page(sid,Guest(device=device),self.db)["credit"],1500)
        self.assertEqual(len(self.db.scalars(select(LoyaltyEntry).where(LoyaltyEntry.store_id==sid)).all()),1)

    def test_mobile_loyalty_and_inbox(self):
        self.enterContext(patch("modules.loyalty.club.providers.vapid_public_key",return_value="test"))
        from modules.loyalty.club import book, guest, Guest, tick
        from modules.loyalty.services import LoyaltyService
        from database.schema import LoyaltyProgram, MobileOrder
        self.store.plan = "custom"
        sid = self.store.id
        self.db.add(LoyaltyProgram(store_id=sid, enabled=True))
        row, state = book(self.db,sid,True)
        state["config"].update(rate=1,cashback=5)
        state["campaigns"].append(dict(id="welcome",kind="first",message="Hello",perk="Tea",
                                      active=True,days=21,repeat=True,start=0,done=False))
        row.data=state
        self.db.commit()
        o, token = self.ticket()
        self.db.add(MobileOrder(store_id=sid,order_id=o.id,total_cents=15000))
        self.db.commit()
        loyalty = LoyaltyService(self.db)
        device = secrets.token_hex(24)
        loyalty.claim(o,device)
        self.service.update_status(o.id,OrderStatus.READY)
        self.service.update_status(o.id,OrderStatus.COLLECTED)
        loyalty.claim(o,device)
        def inbox(**kwargs):
            return guest(token, Guest(device=device,**kwargs), self.db)
        result = inbox()
        self.assertEqual((result["points"],result["credit"],result["messages"]), (150,750,[]))
        subscription=dict(provider="web_push",endpoint="https://fcm.googleapis.com/fcm/send/test",
                          p256dh="x"*90,auth="x"*22)
        with self.assertRaises(HTTPException):
            inbox(subscription=subscription)
        self.db.rollback()
        self.assertEqual(inbox(consent=True,subscription=subscription)["messages"],["Hello"])
        with patch("modules.loyalty.club.SessionLocal",self.factory):
            tick()
            tick()
        self.assertEqual(len(inbox(open=True)["perks"]),1)
        from modules.loyalty.delivery import dispatch
        from modules.wallet.services import WalletService, serial_for
        from database.schema import LoyaltyJob
        from modules.notifications.providers import PushResult
        self.send_web.return_value=PushResult(False)
        dispatch(self.factory)
        queued=self.db.scalar(select(LoyaltyJob).where(LoyaltyJob.store_id==sid,LoyaltyJob.channel=="web"))
        self.assertEqual((queued.attempts,queued.status),(1,"queued"))
        queued.due=datetime.now(timezone.utc)-timedelta(seconds=1)
        self.db.commit()
        self.send_web.return_value=PushResult(True)
        dispatch(self.factory)
        self.db.refresh(queued)
        self.assertEqual(queued.status,"accepted")
        self.assertEqual(self.send_web.call_args.args[-1]["url"],f"/club/{sid}")
        serial=serial_for(sid,result["code"])
        wallet=WalletService(self.db).card(serial)
        self.assertEqual((wallet["points"],wallet["credit"],wallet["perks"]), (150,750,1))
        self.assertGreater(wallet["changed_at"],0)
        with self.assertRaises(HTTPException):
            loyalty.restore(o,secrets.token_hex(24),result["code"])
        self.assertEqual(inbox(consent=False)["messages"],[])
        self.assertFalse(inbox()["push"])

    def due(self, order):
        order.retry_due_at = datetime.now(timezone.utc) - timedelta(seconds=1)
        self.db.commit()
        self.pager.process_due()
        self.db.refresh(order)

    def test_two_workers_only_repeat_once(self):
        order, token = self.ticket(push=True)
        self.service.update_status(order.id, OrderStatus.READY)
        self.pager.deliver_for_order(order.id)
        self.assertEqual((order.retry_due_at-order.ready_at).total_seconds(), 60)
        self.pager.process_due()
        self.assertEqual(self.send.call_count, 1)
        order.retry_due_at = datetime.now(timezone.utc) - timedelta(seconds=1)
        self.db.commit()
        with ThreadPoolExecutor(max_workers=2) as pool:
            list(pool.map(lambda _: self.pager.process_due(), range(2)))
        self.pager.process_due()
        self.db.refresh(order)
        self.assertEqual(self.send.call_count, 2)
        self.assertIsNotNone(order.auto_ring_at)
        self.assertEqual(order.auto_ring_at, self.qr.track(token).ring_requested_at)
        self.assertIsNone(order.retry_due_at)
        self.pager.attach_attempts(self.db, [order])
        self.assertEqual([a["state"] for a in order.attempts], ["sent","sent"])

    def test_seen_coming_collected_unscanned_and_manual_suppress_auto(self):
        for i, action in enumerate(["seen","coming","collected","unscanned","manual","cancelled"],1):
            order, token = self.ticket(i, scan=action!="unscanned")
            self.service.update_status(order.id, OrderStatus.CANCELLED if action=="cancelled" else OrderStatus.READY)
            if action=="seen": self.qr.seen(token)
            if action=="coming": self.qr.coming(token)
            if action=="collected": self.service.update_status(order.id, OrderStatus.COLLECTED)
            if action=="manual": self.service.ring_again(order.id)
            self.due(order)
            self.assertIsNone(order.auto_ring_at, action)

    def test_revoked_qr_prevents_repeat(self):
        order,_ = self.ticket()
        self.service.update_status(order.id, OrderStatus.READY)
        order.qr_code.revoked_at = datetime.now(timezone.utc)
        self.due(order)
        self.assertIsNone(order.auto_ring_at)

    def test_failed_push_is_not_seen(self):
        from modules.notifications.providers import PushResult
        self.send.return_value = PushResult(False, error="test failure")
        order, _ = self.ticket(push=True)
        self.service.update_status(order.id, OrderStatus.READY)
        self.pager.deliver_for_order(order.id)
        self.pager.attach_attempts(self.db,[order])
        self.assertEqual(order.attempts[0]["state"], "failed")
        self.assertIsNone(order.customer_seen_at)
        self.assertNotIn("test failure", str(order.attempts))

    def test_queue_advance_and_no_duplicate(self):
        first, _ = self.ticket()
        second, token = self.ticket(2, push=True)
        self.assertEqual(self.qr.track(token).ahead,1)
        self.service.update_status(first.id, OrderStatus.READY)
        self.pager.advance_queue(first.id)
        self.pager.advance_queue(first.id)
        self.assertEqual(self.qr.track(token).ahead,0)
        self.send.assert_called_once()
        self.assertIn("yaklaştı", self.send.call_args.args[2])

    def test_feedback_permission_and_resolution(self):
        o, token = self.ticket()
        p = self.pager
        with self.assertRaises(HTTPException):
            p.feedback(token,p.Feedback(message="Too early"),self.db)
        self.service.update_status(o.id,OrderStatus.READY)
        self.service.update_status(o.id,OrderStatus.COLLECTED)
        for text in ["Private note", "Duplicate"]:
            p.feedback(token,p.Feedback(message=text),self.db)
        self.assertTrue(self.qr.track(token).feedback_sent)
        self.assertNotIn("Private note",str(self.qr.track(token)))
        users = [User(name="Café",store_id=o.store_id,phone=secrets.token_hex(8),
                      role=role,password_hash="unused") for role in (UserRole.STAFF,UserRole.MANAGER)]
        self.db.add_all(users)
        self.db.commit()
        with self.assertRaises(HTTPException):
            p.inbox(o.store_id,users[0].id,self.db)
        with self.assertRaises(HTTPException):
            p.inbox(secrets.token_hex(16),users[1].id,self.db)
        result = p.inbox(o.store_id,users[1].id,self.db)
        self.assertEqual([r["message"] for r in result],["Private note"])
        p.resolve(o.id,o.store_id,users[1].id,self.db)
        self.assertIsNotNone(p.inbox(o.store_id,users[1].id,self.db)[0]["resolved"])

    def test_whatsapp_opt_in_and_single_attempt(self):
        p = self.pager
        order, token = self.ticket()
        self.assertIsNone(self.qr.track(token).whatsapp_link)
        with patch.dict(os.environ,PAGER_WA_NUMBER="900000000",PAGER_WA_SENDER_ID="test",
                        PAGER_WA_SIGNING_KEY="fake",PAGER_WA_GRAPH_VERSION="stub",PAGER_WA_TOKEN="mock"):
            self.assertIn("wa.me",self.qr.track(token).whatsapp_link)
            body = p.OptIn(order_id=order.id,phone="900000000",code="a"*24)
            with self.assertRaises(HTTPException):
                p.opt_in(body,self.db)
            body.code = p.consent_code(order)
            p.opt_in(body,self.db)
            self.assertTrue(self.qr.track(token).whatsapp_active)
            self.service.update_status(order.id,OrderStatus.READY)
            p.send_whatsapp(order.id)
            p.send_whatsapp(order.id)
            self.http.assert_called_once()
            self.assertIsNone(self.db.get(PagerWhatsApp,order.id).phone)

    def test_expired_and_already_collected_push_suppressed(self):
        for i in [1,2]:
            order,_ = self.ticket(num=i,push=True)
            self.service.update_status(order.id,OrderStatus.READY)
            if i == 1:
                self.service.update_status(order.id,OrderStatus.COLLECTED)
            else:
                order.notification_subscriptions[0].expires_at = datetime.now(timezone.utc)-timedelta(seconds=1)
                self.db.commit()
            self.pager.deliver_for_order(order.id)
            n = self.db.scalar(select(Notification).where(Notification.order_id == order.id))
            self.assertEqual(n.status, NotificationStatus.FAILED)
        self.send.assert_not_called()
