from uuid import UUID

from fastapi import APIRouter, BackgroundTasks, Depends, Request, Response
from sqlalchemy.orm import Session

from database.init_db import get_db
from database.schema import UserRole
from modules.auth.permissions import require_actor
from modules.qr.services import QRService

from .schemas import (
    CarOrder,
    CarPage,
    DeliveryBody,
    DeliveryList,
    DeliveryState,
    MenuBody,
    MenuResponse, MenuVisitBody,
    MobileSettings,
    MobileSettingsResponse,
    DeclineBody,
    DiscountBody,
    DiscountList,
    DiscountOut,
    DiscountPatch,
    PhoneCodeBody,
    PhoneOrder,
    PhoneOrderList,
    PhoneToken,
    PhoneVerifyBody,
    PlaceOrder,
    PlacedOrder,
    PublicMenu,
    Quote,
    QuoteOut,
    RefundBody,
    WaiterAck,
    WaiterBody,
    WaiterCallList,
)
from .extras import ExtraService
from .services import MobileService

from modules.billing import plans

router = APIRouter(tags=["Mobile orders and menu"])


def _private(response: Response) -> None:
    response.headers["Cache-Control"] = "no-store"
    response.headers["Referrer-Policy"] = "no-referrer"


# --- Customer's phone ------------------------------------------------------------------------

@router.get("/track/{token}/delivery", response_model=DeliveryState)
def get_delivery(token: str, response: Response, db: Session = Depends(get_db)):
    _private(response)
    _, order = QRService(db)._resolve(token)
    return MobileService(db).state(order)


@router.post("/track/{token}/delivery", response_model=DeliveryState)
def choose_delivery(token: str, body: DeliveryBody, response: Response, db: Session = Depends(get_db)):
    _private(response)
    _, order = QRService(db)._resolve(token)
    return MobileService(db).choose(order, body)


@router.post("/stores/{store_id}/menu/visit")
def visit_menu(store_id: UUID, body: MenuVisitBody, db: Session = Depends(get_db)):
    MobileService(db).visit(store_id, body.visitor)
    return {"ok": True}


@router.get("/stores/{store_id}/menu/public", response_model=PublicMenu)
def public_menu(store_id: UUID, db: Session = Depends(get_db)):
    return MobileService(db).public_menu(store_id)


@router.post("/stores/{store_id}/menu/order", response_model=PlacedOrder)
def place_order(store_id: UUID, body: PlaceOrder, db: Session = Depends(get_db)):
    """A customer sends their order from the menu on their phone."""
    return MobileService(db).place_order(store_id, body)


@router.get("/stores/{store_id}/car/public", response_model=CarPage)
def car_page(store_id: UUID, db: Session = Depends(get_db)):
    return MobileService(db).car_page(store_id)


@router.post("/stores/{store_id}/car/order", response_model=PlacedOrder)
def car_order(store_id: UUID, body: CarOrder, db: Session = Depends(get_db)):
    """The car page: a customer sends what they want, their car, and their order number if they have one."""
    return MobileService(db).car_order(store_id, body)


# --- Staff -----------------------------------------------------------------------------------

@router.get("/stores/{store_id}/mobile-orders", response_model=MobileSettingsResponse)
def get_mobile(store_id: UUID, actor_id: UUID, db: Session = Depends(get_db)):
    require_actor(db, store_id, actor_id, UserRole.STAFF)
    return MobileService(db).get_settings(store_id)


@router.put("/stores/{store_id}/mobile-orders", response_model=MobileSettingsResponse)
def save_mobile(store_id: UUID, actor_id: UUID, body: MobileSettings, db: Session = Depends(get_db)):
    require_actor(db, store_id, actor_id, UserRole.MANAGER)
    if body.enabled and (body.car_enabled or body.table_enabled or body.collect_enabled):
        plans.require(db, store_id, "mobile_orders")
    return MobileService(db).save_settings(store_id, body)


@router.get("/stores/{store_id}/deliveries", response_model=DeliveryList)
def get_deliveries(store_id: UUID, actor_id: UUID, db: Session = Depends(get_db)):
    require_actor(db, store_id, actor_id, UserRole.STAFF)
    return MobileService(db).deliveries(store_id)


@router.get("/stores/{store_id}/menu", response_model=MenuResponse)
def get_menu(store_id: UUID, actor_id: UUID, db: Session = Depends(get_db)):
    require_actor(db, store_id, actor_id, UserRole.STAFF)
    from datetime import datetime
    from zoneinfo import ZoneInfo
    from sqlalchemy import func, select
    from database.schema import MenuVisit, Store
    menu = MobileService(db).get_menu(store_id)
    today = datetime.now(ZoneInfo(db.get(Store, store_id).timezone)).date()
    menu.visitors_today = db.scalar(select(func.count()).select_from(MenuVisit).where(
        MenuVisit.store_id == store_id, MenuVisit.day == today))
    return menu


@router.put("/stores/{store_id}/menu", response_model=MenuResponse)
def save_menu(store_id: UUID, actor_id: UUID, body: MenuBody, db: Session = Depends(get_db)):
    require_actor(db, store_id, actor_id, UserRole.MANAGER)
    if body.enabled:
        plans.require(db, store_id, "menu")
    return MobileService(db).save_menu(store_id, body)


@router.get("/stores/{store_id}/menu/items/{item_id}/photo", response_class=Response)
def get_photo(store_id: UUID, item_id: UUID, db: Session = Depends(get_db)):
    photo = MobileService(db).get_photo(store_id, item_id)
    return Response(content=photo.data, media_type=photo.content_type, headers={"Cache-Control": "public, max-age=300"})


@router.put("/stores/{store_id}/menu/items/{item_id}/photo", response_model=MenuResponse)
async def put_photo(store_id: UUID, item_id: UUID, actor_id: UUID, request: Request, db: Session = Depends(get_db)):
    require_actor(db, store_id, actor_id, UserRole.MANAGER)
    plans.require(db, store_id, "menu")
    return MobileService(db).put_photo(store_id, item_id, await request.body())


@router.delete("/stores/{store_id}/menu/items/{item_id}/photo", response_model=MenuResponse)
def delete_photo(store_id: UUID, item_id: UUID, actor_id: UUID, db: Session = Depends(get_db)):
    require_actor(db, store_id, actor_id, UserRole.MANAGER)
    return MobileService(db).delete_photo(store_id, item_id)


# --- Phone ordering extras: quote, phone check, waiter, codes, accepting, refunds ---------------

@router.post("/stores/{store_id}/menu/quote", response_model=QuoteOut)
def quote(store_id: UUID, body: Quote, response: Response, db: Session = Depends(get_db)):
    """A cart's subtotal, discount, tip and total, worked out by the server."""
    _private(response)
    return MobileService(db).quote(store_id, body)


@router.post("/stores/{store_id}/menu/phone/code")
def phone_code(store_id: UUID, body: PhoneCodeBody, db: Session = Depends(get_db)):
    ExtraService(db).request_phone_code(store_id, body.phone)
    return {"ok": True}


@router.post("/stores/{store_id}/menu/phone/verify", response_model=PhoneToken)
def phone_verify(store_id: UUID, body: PhoneVerifyBody, response: Response, db: Session = Depends(get_db)):
    _private(response)
    return ExtraService(db).check_phone_code(store_id, body.phone, body.code)


@router.post("/stores/{store_id}/waiter", response_model=WaiterAck)
def call_waiter(store_id: UUID, body: WaiterBody, db: Session = Depends(get_db)):
    """A guest at a table (from the table's QR) asks for a waiter."""
    return ExtraService(db).call_waiter(store_id, body.table_label, branch_id=body.branch_id, bill=body.bill)


@router.post("/track/{token}/waiter", response_model=WaiterAck)
def call_waiter_from_order(token: str, bill: bool = False, db: Session = Depends(get_db)):
    """The same, from a table order's tracking page: the table is the one on the order."""
    from database.schema import OrderDelivery

    _, order = QRService(db)._resolve(token)
    row = db.get(OrderDelivery, order.id)
    if row is None or row.mode != "table" or not row.table_label:
        from fastapi import HTTPException

        raise HTTPException(status_code=409, detail="This order isn't for a table")
    return ExtraService(db).call_waiter(order.store_id, row.table_label, order.id, order.branch_id, bill)


@router.get("/stores/{store_id}/waiter-calls", response_model=WaiterCallList)
def waiter_calls(store_id: UUID, actor_id: UUID, db: Session = Depends(get_db)):
    require_actor(db, store_id, actor_id, UserRole.STAFF)
    return ExtraService(db).open_calls(store_id)


@router.post("/stores/{store_id}/waiter-calls/{call_id}/done")
def waiter_call_done(store_id: UUID, call_id: UUID, actor_id: UUID, db: Session = Depends(get_db)):
    require_actor(db, store_id, actor_id, UserRole.STAFF)
    ExtraService(db).resolve_call(store_id, call_id, actor_id)
    return {"ok": True}


@router.get("/stores/{store_id}/discounts", response_model=DiscountList)
def discounts(store_id: UUID, actor_id: UUID, db: Session = Depends(get_db)):
    require_actor(db, store_id, actor_id, UserRole.MANAGER)
    return ExtraService(db).list_codes(store_id)


@router.post("/stores/{store_id}/discounts", response_model=DiscountOut, status_code=201)
def create_discount(store_id: UUID, actor_id: UUID, body: DiscountBody, db: Session = Depends(get_db)):
    require_actor(db, store_id, actor_id, UserRole.MANAGER)
    plans.require(db, store_id, "mobile_orders")
    return ExtraService(db).create_code(store_id, body)


@router.patch("/stores/{store_id}/discounts/{code_id}", response_model=DiscountOut)
def patch_discount(store_id: UUID, code_id: UUID, actor_id: UUID, body: DiscountPatch, db: Session = Depends(get_db)):
    require_actor(db, store_id, actor_id, UserRole.MANAGER)
    return ExtraService(db).set_code_active(store_id, code_id, body.active)


@router.delete("/stores/{store_id}/discounts/{code_id}")
def delete_discount(store_id: UUID, code_id: UUID, actor_id: UUID, db: Session = Depends(get_db)):
    require_actor(db, store_id, actor_id, UserRole.MANAGER)
    ExtraService(db).delete_code(store_id, code_id)
    return {"ok": True}


@router.get("/stores/{store_id}/phone-orders", response_model=PhoneOrderList)
def phone_orders(store_id: UUID, actor_id: UUID, days: int = 14, db: Session = Depends(get_db)):
    require_actor(db, store_id, actor_id, UserRole.MANAGER)
    return ExtraService(db).phone_orders(store_id, max(1, min(days, 60)))


@router.post("/stores/{store_id}/orders/{order_id}/refund", response_model=PhoneOrder)
def refund_order(store_id: UUID, order_id: UUID, actor_id: UUID, body: RefundBody, db: Session = Depends(get_db)):
    require_actor(db, store_id, actor_id, UserRole.MANAGER)
    return ExtraService(db).refund(store_id, order_id, actor_id, body)


@router.post("/stores/{store_id}/orders/{order_id}/accept")
def accept_order(store_id: UUID, order_id: UUID, actor_id: UUID, db: Session = Depends(get_db)):
    require_actor(db, store_id, actor_id, UserRole.STAFF)
    ExtraService(db).accept(store_id, order_id)
    return {"ok": True}


@router.post("/stores/{store_id}/orders/{order_id}/decline")
def decline_order(
    store_id: UUID, order_id: UUID, actor_id: UUID, body: DeclineBody,
    background: BackgroundTasks, db: Session = Depends(get_db),
):
    """Staff turn a phone order down (manual acceptance). The guest's phone is told it was cancelled."""
    from database.schema import OrderStatus
    from modules.notifications.services import deliver_for_order
    from modules.orders.services import OrderService
    from modules.pager import advance_queue, send_whatsapp

    require_actor(db, store_id, actor_id, UserRole.STAFF)
    order = ExtraService(db).prepare_decline(store_id, order_id, body.reason)
    OrderService(db).update_status(order.id, OrderStatus.CANCELLED, store_id)
    background.add_task(deliver_for_order, order.id)
    background.add_task(advance_queue, order.id)
    background.add_task(send_whatsapp, order.id)
    return {"ok": True}
