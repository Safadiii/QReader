"""Local loyalty pilot. Serialize changes per store and keep value in integer kuruş."""
import csv
import time
import hashlib
import hmac
from sqlalchemy import func
from database.schema import LoyaltyJob, LoyaltyEntry
from modules.notifications.schemas import WebPushSubscription
from modules.notifications import providers
from modules.wallet import push
from modules.wallet.google import google_public
from .delivery import enqueue, google_ready, prune
import io
import re
import secrets
from copy import deepcopy
from datetime import datetime, timezone, timedelta
from uuid import UUID
from zoneinfo import ZoneInfo

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.dialects.postgresql import insert

from database.init_db import SessionLocal, get_db
from database.schema import (LoyaltyBook, LoyaltyCard, LoyaltyStamp, MobileOrder,
                             OpeningStamps, Store, UserRole)
from modules.auth.permissions import require_actor
from modules.billing import plans
from modules.qr.services import QRService
from .members import directory
from .services import owner_hash

router = APIRouter()
DEFAULT = dict(silver=5, gold=10, rate=0, cashback=0,
               rewards=[["Espresso", 150], ["Latte", 300], ["Kahve paketi", 800]])


def book(db, sid, create=False):
    if create:
        db.execute(insert(LoyaltyBook).values(store_id=sid, data={}).on_conflict_do_nothing())
    row = db.get(LoyaltyBook, sid, with_for_update=True, populate_existing=True)
    if not row:
        return None, None
    state = dict(config=DEFAULT.copy(), people={}, gifts={}, campaigns=[], events=[], inbox=[], requests={})
    state.update(deepcopy(row.data))
    return row, state


def save(db, row, s):
    # The locked book carries the current balances. History is append-only.
    for e in s.pop("events", []):
        db.add(LoyaltyEntry(store_id=row.store_id,reference=e.get("ref"),detail=e))
    row.data = s
    db.flush()


def recorded(db, sid, ref):
    return db.scalar(select(LoyaltyEntry.id).where(LoyaltyEntry.store_id==sid,LoyaltyEntry.reference==ref))


def person(s, code):
    return s["people"].setdefault(code, dict(name="", birthday="", consent=False, points=0, credit=0, perks=[]))


def log(s, code, kind, detail, actor="", points=0, credit=0):
    p = person(s, code)
    if p["points"] + points < 0 or p["credit"] + credit < 0:
        raise HTTPException(409, "Insufficient balance")
    p["points"] += points
    p["credit"] += credit
    s["events"].append(dict(code=code, kind=kind, detail=detail, actor=str(actor),
                            points=points, credit=credit, at=datetime.now(timezone.utc).isoformat()))


def sale(s, code, amount, ref, actor=""):
    if any(e.get("ref") == ref for e in s["events"]):
        raise HTTPException(409, "Receipt already recorded")
    cfg = s["config"]
    log(s, code, "sale", f"₺{amount/100:.2f}", actor,
        amount * cfg["rate"] // 100, amount * cfg["cashback"] // 100)
    s["events"][-1]["ref"] = ref


def earn(db, card, oid):
    order = db.get(MobileOrder, oid, with_for_update=True, populate_existing=True)
    # Points and credit come from what was spent on the order, not the tip, and not money given back.
    spend = (order.total_cents - order.tip_cents - order.refunded_cents) if order else 0
    if order and spend > 0:
        row, s = book(db, card.store_id)
        if row and not recorded(db,card.store_id,str(oid)) and not any(e.get("ref") == str(oid) for e in s["events"]):
            sale(s, card.code, spend, str(oid))
            s["events"][-1].update(rate=s["config"]["rate"], cashback=s["config"]["cashback"])
            save(db,row,s)


def adjust_refund(db, order, amount, actor):
    """Reverse only the difference in earned balances, rounding once on remaining spend."""
    sid = order.store_id
    before = max(0, order.total_cents - order.tip_cents - order.refunded_cents)
    if not before:
        return
    row, state = book(db, sid)
    if row is None:
        return
    event = db.scalar(select(LoyaltyEntry.detail).where(
        LoyaltyEntry.store_id == sid, LoyaltyEntry.reference == str(order.order_id)))
    if not event or event["kind"] != "sale":
        return
    after = max(0, before - amount)
    def delta(rate, field):
        if rate in event:
            return after * event[rate] // 100 - before * event[rate] // 100
        # Older receipts lack rates. Prorate their original award cumulatively.
        base = order.total_cents - order.tip_cents
        return after * event[field] // base - before * event[field] // base
    points, credit = delta("rate", "points"), delta("cashback", "credit")
    if not (points or credit):
        return
    code = event["code"]
    while code in state.get("merged_into", {}):
        code = state["merged_into"][code]
    member = person(state, code)
    if member["points"] < -points or member["credit"] < -credit:
        raise HTTPException(409, "Rewards already spent. Review the member balance before recording this refund.")
    log(state, code, "refund", f"₺{amount/100:.2f} · {order.order_id}", actor, points, credit)
    save(db, row, state)
    enqueue(db, sid, code)


def merge(db, source, into):
    opening = db.get(OpeningStamps, source.id)
    if opening:
        target = db.get(OpeningStamps, into.id)
        if target:
            target.amount += opening.amount
            db.delete(opening)
        else:
            opening.card_id = into.id
    row, s = book(db, source.store_id)
    if not row:
        return
    for code in (source.code, into.code):
        s.get("subscriptions", {}).pop(code, None)
        s.get("approvals", {}).pop(code, None)
    if source.code != into.code:
        s.setdefault("merged_into", {})[source.code] = into.code
    old = s["people"].pop(source.code, None)
    if old:
        p = person(s, into.code)
        for k in ("points", "credit", "perks"):
            p[k] += old[k]
    for e in s["events"] + s["inbox"]:
        if e["code"] == source.code:
            e["code"] = into.code
    save(db,row,s)


def audience(db, sid, s, code=None):
    data = directory(db, sid, unlimited=True, code=code)
    cfg = s["config"]
    for c in data["members"]:
        c.update(person(s, c["code"]))
        c["tier"] = 2 if c["orders"] >= cfg["gold"] else int(c["orders"] >= cfg["silver"])
    return data


def run(db, sid, s, data, single=False):
    now = datetime.now(timezone.utc)
    today = now.astimezone(ZoneInfo(db.get(Store, sid).timezone))
    sent = {(i["id"], i["code"], i["period"]) for i in s["inbox"]}
    for rule in s["campaigns"]:
        if (single and not rule["repeat"]) or not rule["active"] or rule["start"] > now.timestamp():
            continue
        kind = rule["kind"]
        for c in data["members"]:
            if not c["consent"]:
                continue
            match = dict(all=True, close=c["stamps"] == data["goal"]-1,
                         ready=c["stamps"] >= data["goal"], first=c["orders"] == 1,
                         birthday=c["birthday"] == today.strftime("%m-%d"),
                         inactive=c["orders"] > 0 and c["days"] >= rule["days"])
            if not match[kind]:
                continue
            period = (str(today.year) if kind == "birthday" else str(c["last"]) if kind == "inactive" else "once")
            if (rule["id"], c["code"], period) not in sent:
                if rule.get("perk"):
                    person(s, c["code"])["perks"].append(dict(id=secrets.token_hex(16), title=rule["perk"]))
                    log(s, c["code"], "comp", rule["perk"], rule["id"])
                    enqueue(db, sid, c["code"])
                sub = s.get("subscriptions", {}).get(c["code"])
                if sub:
                    db.add(LoyaltyJob(store_id=sid, code=c["code"], channel="web", payload={
                        "message":rule["message"],"subscription":sub["id"],"expires":time.time()+3600}))
                s["inbox"].append(dict(id=rule["id"], code=c["code"], period=period,
                                       message=rule["message"], at=now.isoformat(), read=False))
        if not rule["repeat"]:
            rule["active"] = False
            rule["done"] = True


def tick():
    with SessionLocal() as db:
        prune(db)
        db.commit()
        for sid in db.scalars(select(LoyaltyBook.store_id)).all():
            row, s = book(db, sid)
            if row and any(r["active"] for r in s["campaigns"]) and plans.has(db, sid, "loyalty"):
                run(db, sid, s, audience(db, sid, s))
                save(db,row,s)
            db.commit()


def analytics(db, sid, s):
    visits = {}
    if s["inbox"]:
        first = min(i["at"] for i in s["inbox"])
        for code, at in db.execute(select(LoyaltyCard.code, LoyaltyStamp.confirmed_at)
                .join(LoyaltyStamp, LoyaltyStamp.card_id == LoyaltyCard.id)
                .where(LoyaltyCard.store_id == sid, LoyaltyStamp.confirmed_at > datetime.fromisoformat(first))):
            visits.setdefault(code, []).append(at)
    result = deepcopy(s["campaigns"])
    for r in result:
        messages = [i for i in s["inbox"] if i["id"] == r["id"]]
        def returned(i):
            start = datetime.fromisoformat(i["at"])
            return any(start < v <= start + timedelta(days=14) for v in visits.get(i["code"], []))
        r.update(posted=len(messages), opened=sum(i["read"] for i in messages),
                 returned=sum(returned(i) for i in messages))
    return result


class Action(BaseModel):
    action: str = "view"
    approval: str = Field("", max_length=8, pattern=r"^[0-9]*$")
    id: str = Field("", max_length=64)
    code: str = Field("", max_length=8)
    amount: int = Field(0, ge=0, le=10000000)
    label: str = Field("", max_length=160)
    perk: str = Field("", max_length=60)
    kind: str = ""
    days: int = Field(21, ge=1, le=365)
    start: int = Field(0, ge=0, le=4102444800)
    repeat: bool = False
    silver: int = Field(5, ge=1, le=999)
    gold: int = Field(10, ge=2, le=1000)
    rate: int = Field(0, ge=0, le=100)
    cashback: int = Field(0, ge=0, le=100)
    rewards: list[tuple[str, int]] = Field(default_factory=list, max_length=3)
    csv: str = Field("", max_length=100000)


def imports(db, sid, raw):
    try:
        reader = csv.DictReader(io.StringIO(raw.lstrip("\ufeff")), strict=True)
        if reader.fieldnames != ["code", "name", "stamps", "points"]:
            raise ValueError
        seen, items = set(), []
        for r in reader:
            code = r["code"].strip().upper()
            stamps, points = int(r["stamps"]), int(r["points"])
            if (None in r or not re.fullmatch("[A-Z0-9]{8}", code) or code in seen
                    or len(r["name"]) > 60 or not 0 <= stamps <= 1000 or not 0 <= points <= 1000000):
                raise ValueError
            seen.add(code)
            items.append(dict(code=code, name=r["name"], stamps=stamps, points=points))
        if not 1 <= len(items) <= 500:
            raise ValueError
    except (csv.Error, ValueError, TypeError, AttributeError, KeyError):
        raise HTTPException(422, "Use code,name,stamps,points with 1–500 unique eight-character cards")
    if db.scalar(select(LoyaltyCard.id).where(LoyaltyCard.store_id == sid, LoyaltyCard.code.in_(seen))):
        raise HTTPException(409, "Card already exists. No rows imported.")
    return items


@router.post("/stores/{store_id}/loyalty/club")
def club(store_id: UUID, actor_id: UUID, body: Action, db=Depends(get_db)):
    actor = require_actor(db, store_id, actor_id, UserRole.OWNER if body.action in ("issue","import","config") else UserRole.MANAGER)
    plans.require(db, store_id, "loyalty")
    row, s = book(db, store_id, True)
    a, code, label = body.action, body.code, body.label.strip()
    data = audience(db, store_id, s)
    extra = {}
    if a == "check":
        extra["preview"] = imports(db, store_id, body.csv)
    elif a != "view":
        if not body.id or body.id in s["requests"]:
            raise HTTPException(409, "Duplicate or missing operation ID")
        s["requests"][body.id] = a
        if a in ("sale", "redeem", "comp", "use", "credit", "claim"):
            if not any(c["code"] == code for c in data["members"]):
                raise HTTPException(404, "Unknown card")
            p = person(s, code)
        if a == "config" and body.gold > body.silver and len(body.rewards)==3 and all(
                0 < cost <= 1000000 and 0 < len(name.strip()) <= 50 for name,cost in body.rewards):
            s["config"] = dict(silver=body.silver, gold=body.gold, rate=body.rate,
                               cashback=body.cashback, rewards=body.rewards)
        elif a == "sale" and label and body.amount:
            ref = "till:"+label.upper()
            if recorded(db,store_id,ref):
                raise HTTPException(409,"Receipt already recorded")
            sale(s, code, body.amount, ref, actor_id)
        elif a == "redeem" and body.amount < 3:
            name, cost = s["config"]["rewards"][body.amount]
            if label != f"{name}/{cost}":
                raise HTTPException(409, "Reward changed")
            log(s, code, a, name, actor_id, -cost)
        elif a == "credit" and body.amount:
            auth = s.get("approvals", {}).get(code)
            if not auth or auth["until"] < time.time() or auth["amount"] != body.amount:
                raise HTTPException(409, "Ask the customer to approve this exact amount")
            if not hmac.compare_digest(auth["digest"], hashlib.sha256(body.approval.encode()).hexdigest()):
                auth["tries"] -= 1
                if auth["tries"] <= 0:
                    del s["approvals"][code]
                save(db,row,s)
                db.commit()
                raise HTTPException(409, "Invalid approval")
            del s["approvals"][code]
            log(s, code, a, "Store credit", actor_id, credit=-body.amount)
        elif a == "comp" and label:
            p["perks"].append(dict(id=body.id, title=label))
            log(s, code, a, label, actor_id)
        elif a == "use" and any(x["id"] == label for x in p["perks"]):
            perk = next(x for x in p["perks"] if x["id"] == label)
            p["perks"].remove(perk)
            log(s, code, a, perk["title"], actor_id)
        elif a == "issue" and body.amount:
            token = secrets.token_hex(12).upper()
            s["gifts"][hashlib.sha256(token.encode()).hexdigest()] = body.amount
            extra["gift"] = token
            log(s, "", a, f"₺{body.amount/100:.2f} •{token[-4:]}", actor_id)
        elif a == "claim":
            value = s["gifts"].pop(hashlib.sha256(label.upper().encode()).hexdigest(), None)
            if not value:
                raise HTTPException(409, "Invalid or spent gift")
            log(s, code, a, "•"+label[-4:], actor_id, credit=value)
        elif a == "campaign" and label and body.kind in ("all","close","ready","inactive","first","birthday"):
            s["campaigns"].append(dict(id=body.id, kind=body.kind, message=label, perk=body.perk.strip(), start=body.start,
                                        days=body.days, repeat=body.repeat, active=True, done=False))
        elif a == "toggle" and any(r["id"] == label and not r["done"] for r in s["campaigns"]):
            r = next(r for r in s["campaigns"] if r["id"] == label)
            r["active"] = not r["active"]
        elif a == "import":
            for item in imports(db, store_id, body.csv):
                c = LoyaltyCard(store_id=store_id, code=item["code"], owner_hash=secrets.token_hex(32))
                db.add(c)
                db.flush()
                db.add(OpeningStamps(card_id=c.id, amount=item["stamps"]))
                person(s, c.code)["name"] = item["name"]
                log(s, c.code, a, str(item["stamps"]), actor_id, item["points"])
            db.flush()
        else:
            raise HTTPException(422, "Check the values and try again")
        if a in ("sale","redeem","credit","comp","use","claim"):
            enqueue(db, store_id, code)
        if a == "config":
            from modules.wallet.services import mark_store
            mark_store(db, store_id)
        data = audience(db, store_id, s)
        run(db, store_id, s, data)
    save(db,row,s)
    events = db.scalars(select(LoyaltyEntry.detail).where(LoyaltyEntry.store_id==store_id)
                        .order_by(LoyaltyEntry.id.desc()).limit(500)).all()
    counts = db.execute(select(LoyaltyJob.channel,LoyaltyJob.status,func.count())
                        .where(LoyaltyJob.store_id==store_id).group_by(LoyaltyJob.channel,LoyaltyJob.status))
    delivery = dict(web=bool(providers.vapid_public_key()), apple=push.configured(), google=google_ready(), googlePublic=google_public(),
                    subscriptions=len(s.get("subscriptions",{})), counts={f"{k}_{v}":n for k,v,n in counts})
    out = dict(**data, **extra, owner=actor.role==UserRole.OWNER, store=db.get(Store,store_id).name, delivery=delivery, config=s["config"], campaigns=analytics(db, store_id, s),
               events=events[::-1], inbox=s["inbox"][-500:], outstanding=sum(s["gifts"].values()))
    db.commit()
    return out


class Guest(BaseModel):
    device: str = Field(min_length=16, max_length=256)
    consent: bool | None = None
    birthday: str = ""
    open: bool = False
    subscription: WebPushSubscription | None = None
    disablePush: bool = False
    approve: int = Field(0, ge=0, le=10000000)


@router.post("/track/{token}/club")
def guest(token: str, body: Guest, db=Depends(get_db)):
    _, order = QRService(db)._resolve(token)
    return member_page(order.store_id, body, db)


@router.post("/club/{sid}")
def member_page(sid: UUID, body: Guest, db=Depends(get_db)):
    plans.require(db, sid, "loyalty")
    code = db.scalar(select(LoyaltyCard.code).where(LoyaltyCard.store_id == sid,
                     LoyaltyCard.owner_hash == owner_hash(sid, body.device)).with_for_update())
    row, s = book(db, sid)
    if not code or not row:
        raise HTTPException(404)
    p = person(s, code)
    if body.consent is not None:
        try:
            birthday = datetime.strptime("2000-"+body.birthday, "%Y-%m-%d").strftime("%m-%d") if body.birthday else ""
        except ValueError:
            raise HTTPException(422, "Invalid date")
        p.update(consent=body.consent, birthday=birthday if body.consent else "")
        s.setdefault("consents", []).append(dict(code=code, enabled=body.consent, at=int(time.time())))
    subscriptions = s.setdefault("subscriptions", {})
    if not p["consent"] or body.disablePush:
        if subscriptions.pop(code, None):
            s.setdefault("consents", []).append(dict(code=code,push=False,at=int(time.time())))
    if body.subscription:
        sub = body.subscription
        if not p["consent"] or not providers.vapid_public_key() or not providers.allowed_web_push_endpoint(sub.endpoint):
            raise HTTPException(422, "Push unavailable")
        for key in list(subscriptions):
            if subscriptions[key]["endpoint"] == sub.endpoint:
                del subscriptions[key]
        subscriptions[code] = dict(id=secrets.token_hex(16),endpoint=sub.endpoint,p256dh=sub.p256dh,auth=sub.auth)
        s.setdefault("consents", []).append(dict(code=code,push=True,at=int(time.time())))
    approval = ""
    if body.approve:
        if body.approve > p["credit"]:
            raise HTTPException(409, "Insufficient credit")
        approval = f"{secrets.randbelow(1000000):06d}"
        s.setdefault("approvals", {})[code] = dict(amount=body.approve,until=time.time()+120,tries=5,
                    digest=hashlib.sha256(approval.encode()).hexdigest())
    data = audience(db, sid, s, code)
    run(db, sid, s, data, single=True)
    messages = [i for i in s["inbox"] if i["code"] == code and p["consent"]][-10:]
    if body.open:
        for i in messages:
            i["read"] = True
    current = next((c for c in data["members"] if c["code"] == code), {})
    tier = current.get("tier",0)
    save(db,row,s)
    db.commit()
    return dict(google=google_public(),stamps=current.get("stamps",0),goal=data["goal"],code=code,store=db.get(Store,sid).name,sid=str(sid),approval=approval,
                push=code in subscriptions, pushAvailable=bool(providers.vapid_public_key()),points=p["points"], credit=p["credit"], perks=p["perks"], tier=tier,
                consent=p["consent"], birthday=p["birthday"], messages=[i["message"] for i in messages])
