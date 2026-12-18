"""Transactionally queued wallet refreshes and explicitly opted-in web notifications."""
import time
from datetime import datetime, timedelta, timezone

from sqlalchemy import delete, select
from database.init_db import SessionLocal
from database.schema import LoyaltyJob, LoyaltyBook, Store
from modules.billing import plans
from modules.notifications import providers
from modules.wallet.services import WalletService, serial_for
from modules.wallet import push


from modules.wallet.google import google_ready, google_refresh
from database.schema import GoogleWalletPass


def enqueue(db, sid, code):
    db.add(LoyaltyJob(store_id=sid, code=code, channel="apple"))
    if google_ready() and db.get(GoogleWalletPass,serial_for(sid,code)):
        db.add(LoyaltyJob(store_id=sid, code=code, channel="google"))


def deliver(db, job):
    sid, code = job.store_id, job.code
    serial = serial_for(sid, code)
    if job.channel == "apple":
        registered = WalletService(db).changed({serial}, strict=True)
        return "refreshed" if registered and push.configured() else "local"
    if job.channel == "google":
        state = WalletService(db).card(serial)
        if not state or not google_ready():
            return "skipped"
        return "refreshed" if google_refresh(serial, state) else "skipped"
    row = db.get(LoyaltyBook, sid)
    if not row or not plans.has(db, sid, "loyalty"):
        return "skipped"
    data = row.data
    sub = data.get("subscriptions", {}).get(code)
    if not sub or sub["id"] != job.payload["subscription"] or not data["people"][code]["consent"]:
        return "skipped"
    if time.time() > job.payload["expires"]:
        return "expired"
    result = providers.send_web_push(sub["endpoint"],sub["p256dh"],sub["auth"],
        db.get(Store,sid).name,job.payload["message"],{"url":f"/club/{sid}", "campaign":str(job.id)})
    if result.gone:
        db.refresh(row,with_for_update=True)
        if row.data.get("subscriptions",{}).get(code,{}).get("id") == sub["id"]:
            row.data = {**row.data,"subscriptions":{k:v for k,v in row.data["subscriptions"].items() if k!=code}}
        return "expired"
    if not result.ok:
        raise RuntimeError("Push not accepted")
    return "accepted"


def dispatch(factory=SessionLocal):
    for _ in range(20):
        with factory() as db:
            now = datetime.now(timezone.utc)
            job = db.scalar(select(LoyaltyJob).where(LoyaltyJob.status=="queued", LoyaltyJob.due<=now)
                            .order_by(LoyaltyJob.due).limit(1).with_for_update(skip_locked=True))
            if not job:
                return
            job.attempts += 1
            job.due = now + timedelta(minutes=3)
            jid = job.id
            db.commit()
            try:
                status = deliver(db,job)
            except Exception:
                db.rollback()
                job = db.get(LoyaltyJob,jid)
                status = "failed" if job.attempts>=5 else "queued"
            job.status = status
            job.due = now + timedelta(seconds=min(900,15*2**job.attempts)) if status=="queued" else now
            if status!="queued":
                job.payload = {}
            db.commit()


def prune(db):
    db.execute(delete(LoyaltyJob).where(LoyaltyJob.status!="queued",
                                      LoyaltyJob.due<datetime.now(timezone.utc)-timedelta(days=30)))
