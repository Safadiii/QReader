"""Order-scoped pager events. A worker can be restarted or run on several instances."""
import asyncio
import hashlib
import hmac
import logging
import os
from contextlib import asynccontextmanager
from datetime import datetime, timedelta, timezone
from uuid import UUID
from urllib.parse import quote

import httpx
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import func, select, update
from sqlalchemy.orm import Session

from database.init_db import SessionLocal, get_db
from database.schema import (Branch, Notification, NotificationStatus, NotificationType, Order,
                             OrderStatus, PagerFeedback, PagerWhatsApp, UserRole)
from modules.auth.permissions import require_actor
from modules.notifications.services import NotificationService, deliver_for_order
from modules.qr.services import QRService, is_active

router = APIRouter()
waiting = (OrderStatus.PENDING, OrderStatus.PREPARING)
log = logging.getLogger("uvicorn.error")


def retry_delay():
    try:
        return min(600, max(0, int(os.getenv("PAGER_RETRY_SECONDS", "60"))))
    except ValueError:
        return 60


def attach_attempts(db, orders):
    by_id = {o.id: o for o in orders if o.ready_at or o.near_at}
    if not by_id:
        return
    for order in by_id.values():
        order.attempts = []
    notes = db.execute(select(Notification.order_id, Notification.status, Notification.created_at,
                              Notification.sent_at, Notification.type, Notification.error_message)
                       .where(Notification.order_id.in_(by_id)).order_by(Notification.created_at))
    for oid, status, created, sent, kind, error in notes:
        by_id[oid].attempts.append(dict(channel="push", state="skipped" if error == "Superseded" else status.value,
                                        at=created, sent=sent, kind=kind.value))
    for row in db.scalars(select(PagerWhatsApp).where(PagerWhatsApp.order_id.in_(by_id))):
        by_id[row.order_id].attempts.append(dict(channel="WhatsApp", state=row.state,
            at=row.attempted_at or row.opted_at, kind="order_ready"))


def advance_queue(order_id):
    """Notify the next waiting ticket when the previous ticket leaves the queue."""
    with SessionLocal() as db:
        prior = db.get(Order, order_id)
        if not prior or not prior.branch_id:
            return
        branch = db.get(Branch, prior.branch_id)
        if not branch or branch.mode != "queue":
            return
        nxt = db.scalar(select(Order).where(Order.branch_id == prior.branch_id,
            Order.order_date == prior.order_date, Order.status.in_(waiting))
            .order_by(Order.order_number).limit(1).with_for_update())
        if not nxt or nxt.near_at or nxt.order_number <= prior.order_number or not nxt.qr_code or not is_active(nxt.qr_code):
            return
        nxt.near_at = datetime.now(timezone.utc)
        NotificationService(db).enqueue(nxt, NotificationType.QUEUE_NEAR)
        db.commit()
        deliver_for_order(nxt.id)


def claim_due(db, now):
    due = db.scalars(select(Order).where(Order.retry_due_at <= now)
                     .order_by(Order.retry_due_at).limit(40).with_for_update(skip_locked=True)).all()
    ids = []
    for order in due:
        deadline = order.retry_due_at
        order.retry_due_at = None
        if (order.status != OrderStatus.READY or order.customer_seen_at or order.customer_coming_at
                or order.ring_requested_at or order.auto_ring_at or now - deadline > timedelta(minutes=2)):
            continue
        if (not order.qr_code or not is_active(order.qr_code, now) or
                (not order.scanned_at and not order.notification_subscriptions)):
            continue
        order.auto_ring_at = order.ring_requested_at = now
        NotificationService(db).enqueue(order, NotificationType.ORDER_READY)
        ids.append(order.id)
    db.commit()
    return ids


def whatsapp_enabled():
    return all(os.getenv(k) for k in ("PAGER_WA_NUMBER", "PAGER_WA_SENDER_ID", "PAGER_WA_TOKEN",
                                     "PAGER_WA_SIGNING_KEY", "PAGER_WA_GRAPH_VERSION"))


def consent_code(order):
    # Separate from the tracking URL. Rotating the QR invalidates an old invitation.
    return hmac.new(os.environ["PAGER_WA_SIGNING_KEY"].encode(), order.qr_code.token.encode(),
                    hashlib.sha256).hexdigest()[:24]


def guest_info(db, order):
    if order.status == OrderStatus.COLLECTED:
        return {"feedback_sent": db.get(PagerFeedback, order.id) is not None}
    info = {}
    if order.status not in waiting:
        return info
    branch = db.get(Branch, order.branch_id) if order.branch_id else None
    if branch and branch.mode == "queue":
        info["ahead"] = db.scalar(select(func.count(Order.id)).where(
            Order.branch_id == order.branch_id, Order.order_date == order.order_date,
            Order.status.in_(waiting), Order.order_number < order.order_number))
    if whatsapp_enabled():
        opt = db.get(PagerWhatsApp, order.id)
        info["whatsapp_active"] = bool(opt and opt.state == "waiting")
        if not opt:
            text = f"Siparişim hazır olunca bana bir kez haber ver / Notify me once when ready ALO {order.id} {consent_code(order)}"
            info["whatsapp_link"] = "https://wa.me/" + os.environ["PAGER_WA_NUMBER"] + "?text=" + quote(text)
    return info


class OptIn(BaseModel):
    order_id: UUID
    code: str = Field(pattern="^[a-f0-9]{24}$")
    phone: str = Field(pattern="^[1-9][0-9]{7,14}$")


@router.post("/pager/opt-in")
def opt_in(body: OptIn, db: Session = Depends(get_db)):
    # Only the signed webhook supplies a sender number. No guest-provided destination.
    if not whatsapp_enabled():
        raise HTTPException(404)
    order = db.get(Order, body.order_id, with_for_update=True)
    now = datetime.now(timezone.utc)
    if (not order or order.status not in waiting or not order.qr_code or order.qr_code.revoked_at
            or (order.qr_code.expires_at and order.qr_code.expires_at <= now)
            or not hmac.compare_digest(body.code, consent_code(order))):
        raise HTTPException(409)
    if not db.get(PagerWhatsApp, order.id):
        db.add(PagerWhatsApp(order_id=order.id, phone=body.phone, state="waiting"))
        db.commit()
    return {"ok": True}


def send_whatsapp(order_id):
    if not whatsapp_enabled():
        return
    with SessionLocal() as db:
        row = db.get(PagerWhatsApp, order_id, with_for_update=True)
        if not row or row.state != "waiting":
            return
        order = db.get(Order, order_id)
        now = datetime.now(timezone.utc)
        if order.status in waiting and now - row.opted_at < timedelta(hours=8):
            return
        phone, row.phone = row.phone, None
        if (order.status != OrderStatus.READY or order.customer_coming_at
                or not order.qr_code or not is_active(order.qr_code)
                or now - row.opted_at >= timedelta(hours=8) or now - order.ready_at > timedelta(minutes=2)):
            row.state = "skipped"
            db.commit()
            return
        # Reserve the single send and discard the destination before network I/O.
        row.state, row.attempted_at = "attempted", now
        number = order.order_number
        db.commit()
        try:
            response = httpx.post("https://graph.facebook.com/" + os.environ["PAGER_WA_GRAPH_VERSION"]
                + "/" + os.environ["PAGER_WA_SENDER_ID"] + "/messages",
                headers={"Authorization": "Bearer " + os.environ["PAGER_WA_TOKEN"]}, timeout=6,
                json={"messaging_product": "whatsapp", "to": phone, "type": "text",
                      "text": {"body": f"Alo! #{number} hazır. / Order #{number} is ready."}})
            row.state = "sent" if response.is_success else "failed"
        except httpx.HTTPError:
            row.state = "failed"
        db.commit()


def process_due():
    now = datetime.now(timezone.utc)
    with SessionLocal() as db:
        ids = claim_due(db, now)
        # Recover committed push jobs if a web process stopped before dispatch.
        recovery = db.scalars(select(Notification.order_id).where(
            Notification.status == NotificationStatus.PENDING,
            Notification.created_at < now - timedelta(seconds=12)).distinct().limit(40)).all()
        wa = db.scalars(select(PagerWhatsApp.order_id).join(Order).where(
            PagerWhatsApp.state == "waiting", ~Order.status.in_(waiting)).limit(40)).all()
        db.execute(update(PagerWhatsApp).where(PagerWhatsApp.phone.is_not(None),
            PagerWhatsApp.opted_at < now - timedelta(hours=8)).values(phone=None, state="skipped"))
        db.commit()
    for fn, batch in ((deliver_for_order, set(ids + list(recovery))), (send_whatsapp, wa)):
        for oid in batch:
            try:
                fn(oid)
            except Exception:
                log.exception("Pager dispatch failed for order %s", oid)


@asynccontextmanager
async def lifespan(app):
    stop = asyncio.Event()
    async def work():
        due = 0
        while not stop.is_set():
            try:
                await asyncio.to_thread(process_due)
                if asyncio.get_running_loop().time() >= due:
                    due = asyncio.get_running_loop().time() + 60
                    from modules.loyalty.club import tick
                    await asyncio.to_thread(tick)
            except Exception:
                log.exception("Pager worker failed")
            try:
                await asyncio.wait_for(stop.wait(), timeout=3)
            except asyncio.TimeoutError:
                pass
    async def delivery():
        from modules.loyalty.delivery import dispatch
        while not stop.is_set():
            try:
                await asyncio.to_thread(dispatch)
            except Exception:
                log.exception("Loyalty delivery failed")
            try:
                await asyncio.wait_for(stop.wait(), timeout=3)
            except asyncio.TimeoutError:
                pass
    deliveries = asyncio.create_task(delivery())
    task = asyncio.create_task(work())
    try:
        yield
    finally:
        stop.set()
        await asyncio.gather(task, deliveries)


class Feedback(BaseModel):
    message: str = Field(min_length=1, max_length=500)


@router.post("/track/{token}/feedback")
def feedback(token: str, body: Feedback, db: Session = Depends(get_db)):
    service = QRService(db)
    qr, _ = service._resolve(token)
    order = service.repository.lock_order(qr.order_id)
    if not body.message.strip() or order.status != OrderStatus.COLLECTED or not service._design(order.store_id).ask_rating:
        raise HTTPException(409)
    if not db.get(PagerFeedback, order.id):
        db.add(PagerFeedback(order_id=order.id, message=body.message.strip()))
        db.commit()
    return {"ok": True}


@router.get("/pager/feedback")
def inbox(store_id: UUID, actor_id: UUID, db: Session = Depends(get_db)):
    require_actor(db, store_id, actor_id, UserRole.MANAGER)
    rows = db.execute(select(PagerFeedback, Order.order_number, Branch.name).join(
        Order, PagerFeedback.order_id == Order.id).outerjoin(Branch, Order.branch_id == Branch.id)
        .where(Order.store_id == store_id)
        .order_by(PagerFeedback.resolved_at.is_not(None), PagerFeedback.created_at.desc()).limit(100))
    return [dict(id=f.order_id, message=f.message, at=f.created_at, resolved=f.resolved_at,
                 number=n, branch=b) for f, n, b in rows]


@router.post("/pager/feedback/{order_id}")
def resolve(order_id: UUID, store_id: UUID, actor_id: UUID, db: Session = Depends(get_db)):
    require_actor(db, store_id, actor_id, UserRole.MANAGER)
    f = db.scalar(select(PagerFeedback).join(Order).where(Order.store_id == store_id,
        PagerFeedback.order_id == order_id).with_for_update())
    if not f:
        raise HTTPException(404)
    if not f.resolved_at:
        f.resolved_at, f.resolved_by = datetime.now(timezone.utc), actor_id
        db.commit()
    return {"ok": True}
