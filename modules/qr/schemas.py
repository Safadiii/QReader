from pydantic import BaseModel, Field
from uuid import UUID
from datetime import datetime

from database.schema import OrderStatus
from modules.stores.schemas import StoreSettingsResponse

class QRCodeResponse(BaseModel):
    id: UUID
    order_id: UUID
    tracking_url: str 
    created_at: datetime
    expires_at: datetime | None
    revoked_at: datetime | None
    scanned_at: datetime | None
    is_active: bool


class PublicOrderResponse(BaseModel):
    ahead: int | None = None
    whatsapp_link: str | None = None
    whatsapp_active: bool = False
    feedback_sent: bool = False
    store_name: str
    order_number: int
    status: OrderStatus
    ready_at: datetime | None
    customer_coming_at: datetime | None
    customer_seen_at: datetime | None
    ring_requested_at: datetime | None
    # Phone orders only: whether the café has accepted it, the pickup time, and the money.
    accept_state: str = "accepted"
    decline_reason: str = ""
    scheduled_for: datetime | None = None
    total_cents: int = 0
    refunded_cents: int = 0
    currency: str = "₺"
    # The table, when this is a table order and the café lets guests call a waiter.
    waiter_table: str | None = None
    # The customer's own star rating, once given.
    rating: int | None
    # How the store wants the order page to look and behave.
    design: StoreSettingsResponse


class RatingBody(BaseModel):
    stars: int = Field(ge=1, le=5)