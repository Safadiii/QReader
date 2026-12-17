"""Apple Wallet pass updates: which phones hold which stamp card, and telling them when it changes.

Services that change a card call `mark_card` / `mark_store` inside their transaction. Once that
transaction commits, the phones holding those passes get a push (in a background thread, so the
cashier's tap never waits on Apple). If the transaction rolls back, nothing is sent."""

import threading
import uuid
from datetime import datetime, timezone

from sqlalchemy import delete, event, func, select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import Session

from database.schema import (
    LoyaltyCard,
    LoyaltyProgram,
    Store,
    StoreSettings,
    WalletPass,
    WalletRegistration,
)

from . import push

CARDS_KEY = "wallet_cards"
STORES_KEY = "wallet_stores"


def serial_for(store_id: uuid.UUID, code: str) -> str:
    return f"{store_id}-{code}"


def mark_card(db: Session, card: LoyaltyCard) -> None:
    db.info.setdefault(CARDS_KEY, set()).add((card.store_id, card.code))


def mark_store(db: Session, store_id: uuid.UUID) -> None:
    db.info.setdefault(STORES_KEY, set()).add(store_id)


def _drop_marks(session: Session) -> None:
    session.info.pop(CARDS_KEY, None)
    session.info.pop(STORES_KEY, None)


@event.listens_for(Session, "after_commit")
def _after_commit(session: Session) -> None:
    cards = session.info.pop(CARDS_KEY, set())
    stores = session.info.pop(STORES_KEY, set())
    if cards or stores:
        threading.Thread(target=_announce, args=(set(cards), set(stores)), daemon=True).start()


@event.listens_for(Session, "after_soft_rollback")
def _after_rollback(session: Session, _previous) -> None:
    _drop_marks(session)


def _announce(cards: set[tuple[uuid.UUID, str]], stores: set[uuid.UUID]) -> None:
    from database.init_db import SessionLocal

    try:
        with SessionLocal() as db:
            serials = {serial_for(store_id, code) for store_id, code in cards}
            for store_id in stores:
                like = f"{store_id}-%"
                serials.update(
                    db.scalars(select(WalletRegistration.serial).where(WalletRegistration.serial.like(like)).distinct())
                )
            WalletService(db).changed(serials)
    except Exception as exc:  # never let this reach the request that caused it
        print(f"wallet announce failed: {exc}"[:300])


class WalletService:
    def __init__(self, db: Session):
        self.db = db

    # ---------------------------------------------------- what Apple's web service asks

    def register(self, device: str, pass_type: str, serial: str, push_token: str) -> bool:
        """True when this is a new registration (Apple wants 201 then, 200 otherwise)."""
        existing = self.db.scalar(
            select(WalletRegistration).where(
                WalletRegistration.device_library_id == device,
                WalletRegistration.pass_type == pass_type,
                WalletRegistration.serial == serial,
            )
        )
        if existing is not None:
            existing.push_token = push_token
            self.db.commit()
            return False
        self.db.add(
            WalletRegistration(device_library_id=device, pass_type=pass_type, serial=serial, push_token=push_token)
        )
        self.db.execute(insert(WalletPass).values(serial=serial).on_conflict_do_nothing())
        self.db.commit()
        return True

    def unregister(self, device: str, pass_type: str, serial: str) -> None:
        self.db.execute(
            delete(WalletRegistration).where(
                WalletRegistration.device_library_id == device,
                WalletRegistration.pass_type == pass_type,
                WalletRegistration.serial == serial,
            )
        )
        self.db.commit()

    def updated_since(self, device: str, pass_type: str, since: float | None) -> tuple[list[str], float]:
        """The passes on this phone that changed after `since` (seconds), and the new tag to send back."""
        rows = self.db.execute(
            select(WalletRegistration.serial, func.extract("epoch", WalletPass.changed_at))
            .join(WalletPass, WalletPass.serial == WalletRegistration.serial, isouter=True)
            .where(WalletRegistration.device_library_id == device, WalletRegistration.pass_type == pass_type)
        ).all()
        newest = since or 0.0
        serials: list[str] = []
        for serial, changed in rows:
            changed = float(changed) if changed is not None else 0.0
            if since is None or changed > since:
                serials.append(serial)
            newest = max(newest, changed)
        return serials, newest

    def card(self, serial: str) -> dict | None:
        """The card behind a pass, as the pass should show it now. None if the card is gone."""
        from modules.loyalty.services import LoyaltyService

        store_part, _, code = serial.rpartition("-")
        try:
            store_id = uuid.UUID(store_part)
        except ValueError:
            return None
        card = self.db.scalar(select(LoyaltyCard).where(LoyaltyCard.store_id == store_id, LoyaltyCard.code == code))
        program = self.db.get(LoyaltyProgram, store_id)
        store = self.db.get(Store, store_id)
        if card is None or program is None or store is None or not program.enabled:
            return None
        state = LoyaltyService(self.db)._state(card, program)
        settings = self.db.get(StoreSettings, store_id)
        changed = self.db.scalar(select(func.extract("epoch", WalletPass.changed_at)).where(WalletPass.serial == serial))
        return {
            "store_id": str(store_id),
            "store_name": store.name,
            "lang": "en" if settings is not None and settings.default_language == "en" else "tr",
            "code": card.code,
            "stamps": state.stamps,
            "pending": state.pending,
            "goal": state.goal,
            "reward_name": state.reward_name,
            "reward_ready": state.reward_ready,
            "changed_at": float(changed) if changed is not None else 0.0,
        }

    # ----------------------------------------------------------- telling the phones

    def changed(self, serials: set[str]) -> None:
        if not serials:
            return
        now = datetime.now(timezone.utc)
        for serial in serials:
            self.db.execute(
                insert(WalletPass)
                .values(serial=serial, changed_at=now)
                .on_conflict_do_update(index_elements=[WalletPass.serial], set_={"changed_at": now})
            )
        self.db.commit()
        rows = self.db.execute(
            select(WalletRegistration.push_token).where(WalletRegistration.serial.in_(serials)).distinct()
        ).scalars().all()
        print(f"wallet: changed {sorted(serials)}, {len(rows)} phone(s) to tell")
        gone = push.push(list(rows))
        if gone:
            self.db.execute(delete(WalletRegistration).where(WalletRegistration.push_token.in_(gone)))
            self.db.commit()
