from datetime import datetime, timezone
from zoneinfo import ZoneInfo

from sqlalchemy import select, func
from database.schema import Store, LoyaltyCard, LoyaltyStamp, LoyaltyRedemption
from .services import LoyaltyService


def directory(db, store_id):
    zone = ZoneInfo(db.get(Store, store_id).timezone)
    today = datetime.now(timezone.utc).astimezone(zone).date()
    rows = db.execute(select(LoyaltyCard.id, LoyaltyCard.code, func.count(LoyaltyStamp.id),
                             func.max(LoyaltyStamp.confirmed_at))
                      .join(LoyaltyStamp, LoyaltyStamp.card_id == LoyaltyCard.id)
                      .where(LoyaltyCard.store_id == store_id, LoyaltyStamp.confirmed_at.is_not(None))
                      .group_by(LoyaltyCard.id)
                      .order_by(func.max(LoyaltyStamp.confirmed_at).desc(), LoyaltyCard.id)
                      .limit(1001)).all()
    ids = {r[0] for r in rows[:1000]}
    service = LoyaltyService(db)
    balances = service._balances(ids) if ids else {}
    redeemed = dict(db.execute(select(LoyaltyRedemption.card_id, func.count())
        .where(LoyaltyRedemption.card_id.in_(ids)).group_by(LoyaltyRedemption.card_id)).all())
    return {"limited": len(rows) > 1000, "goal": service.get_program(store_id).stamps_required,
            "members": [dict(code=code, orders=count, stamps=balances[key],
                            days=(today - last.astimezone(zone).date()).days,
                            last=last.astimezone(zone).date(), rewards=redeemed.get(key, 0))
                        for key, code, count, last in rows[:1000]]}
