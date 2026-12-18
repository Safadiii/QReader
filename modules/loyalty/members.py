from datetime import datetime, timezone
from zoneinfo import ZoneInfo

from sqlalchemy import select, func, or_
from database.schema import OpeningStamps
from database.schema import Store, LoyaltyCard, LoyaltyStamp, LoyaltyRedemption
from .services import LoyaltyService


def directory(db, store_id, unlimited=False, code=None):
    limit = None if unlimited else 1000
    zone = ZoneInfo(db.get(Store, store_id).timezone)
    today = datetime.now(timezone.utc).astimezone(zone).date()
    rows = db.execute(select(LoyaltyCard.id, LoyaltyCard.code, func.count(LoyaltyStamp.id),
                             func.coalesce(func.max(LoyaltyStamp.confirmed_at), LoyaltyCard.created_at))
                      .outerjoin(LoyaltyStamp, (LoyaltyStamp.card_id == LoyaltyCard.id) & LoyaltyStamp.confirmed_at.is_not(None))
                      .outerjoin(OpeningStamps, OpeningStamps.card_id == LoyaltyCard.id)
                      .where(LoyaltyCard.store_id == store_id, LoyaltyCard.code == code if code else True, or_(LoyaltyStamp.id.is_not(None), OpeningStamps.card_id.is_not(None)))
                      .group_by(LoyaltyCard.id)
                      .order_by(func.coalesce(func.max(LoyaltyStamp.confirmed_at), LoyaltyCard.created_at).desc(), LoyaltyCard.id)
                      .limit(None if unlimited else 1001)).all()
    ids = {r[0] for r in rows[:limit]}
    service = LoyaltyService(db)
    balances = service._balances(ids) if ids else {}
    redeemed = dict(db.execute(select(LoyaltyRedemption.card_id, func.count())
        .where(LoyaltyRedemption.card_id.in_(ids)).group_by(LoyaltyRedemption.card_id)).all())
    return {"limited": not unlimited and len(rows) > 1000, "goal": service.get_program(store_id).stamps_required,
            "members": [dict(code=code, orders=count, stamps=balances[key],
                            days=(today - last.astimezone(zone).date()).days,
                            last=last.astimezone(zone).date(), rewards=redeemed.get(key, 0))
                        for key, code, count, last in rows[:limit]]}
