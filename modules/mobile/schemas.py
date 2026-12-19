import re
from datetime import datetime
from uuid import UUID

from modules.auth.whatsapp import configured
from pydantic import AwareDatetime, BaseModel, Field, field_validator, model_validator

HHMM = re.compile(r"^([01]\d|2[0-3]):[0-5]\d$")
# Turkish plate: province 01-81, one to three letters (no Q, W, X), two to four digits.
PLATE = re.compile(r"^(0[1-9]|[1-7]\d|8[01])[ABCDEFGHIJKLMNOPRSTUVYZ]{1,3}\d{2,4}$")


def normalize_plate(raw: str) -> str:
    return "".join(ch for ch in raw.upper() if ch.isalnum())


class MobileSettings(BaseModel):
    paused_until: AwareDatetime | None = None
    enabled: bool
    collect_enabled: bool
    car_enabled: bool
    table_enabled: bool
    ask_counter: bool = False
    table_count: int = Field(default=0, ge=0, le=200)
    hours_mode: str = Field(pattern="^(always|custom)$")
    opens: str
    closes: str
    accept_mode: str = Field(default="auto", pattern="^(auto|manual)$")
    tips_enabled: bool = False
    tip_options: str = "5,10,15"
    schedule_enabled: bool = False
    schedule_lead_minutes: int = Field(default=15, ge=5, le=240)
    verify_phone: bool = False
    waiter_enabled: bool = False

    @field_validator("tip_options")
    @classmethod
    def _tips(cls, value: str) -> str:
        try:
            nums = sorted({int(p) for p in value.replace(" ", "").split(",") if p})
        except ValueError:
            raise ValueError("Tips are whole percentages, like 5,10,15") from None
        if not nums or len(nums) > 4 or nums[0] < 1 or nums[-1] > 50:
            raise ValueError("Give one to four tip percentages between 1 and 50")
        return ",".join(str(n) for n in nums)

    @field_validator("opens", "closes")
    @classmethod
    def _time(cls, value: str) -> str:
        if not HHMM.match(value):
            raise ValueError("Use HH:MM")
        return value


class MobileSettingsResponse(MobileSettings):
    whatsapp_ready: bool = Field(default_factory=configured)
    store_id: UUID


class DeliveryBody(BaseModel):
    mode: str = Field(pattern="^(collect|car|table)$")
    car_plate: str | None = Field(default=None, max_length=20)
    car_note: str | None = Field(default=None, max_length=60)
    car_color: str | None = Field(default=None, max_length=20)
    car_model: str | None = Field(default=None, max_length=40)
    table_label: str | None = Field(default=None, max_length=20)


class DeliveryState(BaseModel):
    """What the customer's phone needs: which ways are open, and what was chosen."""
    available: bool
    collect: bool
    car: bool
    table: bool
    mode: str | None = None
    car_plate: str | None = None
    car_note: str | None = None
    car_color: str | None = None
    car_model: str | None = None
    table_label: str | None = None


class LineOut(BaseModel):
    name: str
    qty: int


class DeliveryItem(BaseModel):
    order_id: UUID
    mode: str
    car_plate: str | None
    car_note: str | None
    car_color: str | None = None
    car_model: str | None = None
    table_label: str | None
    # Only for orders placed from the menu on a phone.
    phone_order: bool = False
    customer_name: str = ""
    note: str = ""
    total_cents: int = 0
    subtotal_cents: int = 0
    discount_cents: int = 0
    discount_code: str | None = None
    tip_cents: int = 0
    refunded_cents: int = 0
    scheduled_for: datetime | None = None
    accept_state: str = "accepted"
    phone: str | None = None
    phone_verified: bool = False
    lines: list[LineOut] = []


class DeliveryList(BaseModel):
    items: list[DeliveryItem]


class Choice(BaseModel):
    id: UUID
    name: str = Field(min_length=1, max_length=45, pattern=r"\S")
    en: str = Field(default="", max_length=45)
    ar: str = Field(default="", max_length=45)
    cents: int = Field(ge=0, le=1000000)
    available: bool = True


class OptionGroup(BaseModel):
    name: str = Field(min_length=1, max_length=45, pattern=r"\S")
    en: str = Field(default="", max_length=45)
    ar: str = Field(default="", max_length=45)
    required: bool = False
    multiple: bool = False
    choices: list[Choice] = Field(min_length=1, max_length=20)


class Translation(BaseModel):
    name: str = Field(default="", max_length=80)
    category: str = Field(default="", max_length=40)
    description: str = Field(default="", max_length=200)
    dietary: str = Field(default="", max_length=120)
    allergens: str = Field(default="", max_length=200)


class Catalog(BaseModel):
    groups: list[OptionGroup] = Field(default_factory=list, max_length=8)
    dietary: str = Field(default="", max_length=120)
    allergens: str = Field(default="", max_length=200)
    en: Translation = Field(default_factory=Translation)
    ar: Translation = Field(default_factory=Translation)

    @model_validator(mode="after")
    def unique_ids(self):
        ids = [c.id for g in self.groups for c in g.choices]
        if len(ids) != len(set(ids)):
            raise ValueError("Duplicate option")
        return self


class MenuItemBody(BaseModel):
    catalog: Catalog = Field(default_factory=Catalog)
    id: UUID | None = None
    category: str = Field(default="", max_length=40)
    name: str = Field(min_length=1, max_length=80)
    description: str = Field(default="", max_length=200)
    price_cents: int = Field(ge=0, le=100_000_00)
    available: bool = True
    # Filled in by the server; ignored when sent.
    has_photo: bool = False
    best_seller: bool = False


class MenuBody(BaseModel):
    enabled: bool
    currency: str = Field(default="₺", min_length=1, max_length=4)
    note: str = Field(default="", max_length=200)
    items: list[MenuItemBody] = Field(max_length=300)


class MenuVisitBody(BaseModel):
    visitor: UUID


class MenuResponse(MenuBody):
    visitors_today: int = 0
    store_id: UUID
    items: list[MenuItemBody]


class CartLine(BaseModel):
    choices: list[UUID] = Field(default_factory=list, max_length=160)
    item_id: UUID
    qty: int = Field(ge=1, le=20)


class Pricing(BaseModel):
    """The cart's numbers, as the server works them out (the phone never sets a price)."""
    discount_code: str | None = Field(default=None, max_length=24)
    tip_cents: int = Field(default=0, ge=0, le=100_000_00)


class Quote(Pricing):
    lines: list[CartLine] = Field(min_length=1, max_length=40)


class QuoteOut(BaseModel):
    subtotal_cents: int
    discount_cents: int
    discount_code: str | None = None
    tip_cents: int
    total_cents: int


class PlaceOrder(DeliveryBody, Pricing):
    branch_id: UUID | None = None
    expected_total: int | None = None
    customer_name: str = Field(default="", max_length=40)
    note: str = Field(default="", max_length=200)
    lines: list[CartLine] = Field(min_length=1, max_length=40)
    # "HH:MM" today in the café's time, from the slots the menu offered.
    pickup_time: str | None = Field(default=None, max_length=5)
    phone: str | None = Field(default=None, max_length=24)
    phone_token: str | None = Field(default=None, max_length=120)


class PlacedOrder(BaseModel):
    token: str
    order_number: int
    total_cents: int
    subtotal_cents: int = 0
    discount_cents: int = 0
    tip_cents: int = 0
    awaiting: bool = False


class Ordering(BaseModel):
    available: bool
    collect: bool
    car: bool
    table: bool


class Extras(BaseModel):
    """What else the guest's menu offers, so it only shows what the café turned on."""
    tips: list[int] = []  # percentages; empty = no tips
    slots: list[str] = []  # "HH:MM" pickup times today; empty = no scheduling
    verify_phone: bool = False
    waiter: bool = False
    codes: bool = False  # the café has discount codes, so show the box
    manual_accept: bool = False
    pairs: dict[str, list[str]] = {}  # item id -> ids often ordered with it


class BranchChoice(BaseModel):
    id: UUID
    name: str


class PublicMenu(BaseModel):
    paused_until: datetime | None = None
    branches: list[BranchChoice] = []
    extras: Extras = Extras()
    ordering: Ordering
    store_name: str
    enabled: bool
    currency: str
    note: str
    items: list[MenuItemBody]


class CarOrder(BaseModel):
    """The car page: what the customer wants, their order number if they have one, and their car."""
    order_number: int | None = Field(default=None, ge=1, le=99999)
    # Only needed when the same number is active in more than one branch.
    branch_id: UUID | None = None
    what: str = Field(default="", max_length=300)
    customer_name: str = Field(default="", max_length=40)
    car_plate: str = Field(max_length=20)
    car_color: str | None = Field(default=None, max_length=20)
    car_model: str | None = Field(default=None, max_length=40)
    car_note: str | None = Field(default=None, max_length=60)


class CarPage(BaseModel):
    verify_phone: bool = False
    store_name: str
    available: bool
    menu_url_enabled: bool


# --- discount codes, refunds, waiter, phone check ---------------------------------------------

class DiscountBody(BaseModel):
    code: str = Field(min_length=3, max_length=24, pattern=r"^[A-Za-z0-9_-]+$")
    kind: str = Field(pattern="^(percent|fixed)$")
    value: int = Field(ge=1, le=100_000_00)
    min_cents: int = Field(default=0, ge=0, le=100_000_00)
    max_uses: int | None = Field(default=None, ge=1, le=1_000_000)
    expires_at: datetime | None = None
    active: bool = True

    @field_validator("value")
    @classmethod
    def _percent(cls, value: int, info):
        if info.data.get("kind") == "percent" and value > 100:
            raise ValueError("A percentage is 1 to 100")
        return value


class DiscountOut(DiscountBody):
    id: UUID
    uses: int
    created_at: datetime


class DiscountList(BaseModel):
    items: list[DiscountOut]


class DiscountPatch(BaseModel):
    active: bool


class RefundBody(BaseModel):
    full: bool = False
    amount_cents: int | None = Field(default=None, ge=1, le=100_000_00)
    reason: str = Field(default="", max_length=120)


class RefundOut(BaseModel):
    id: UUID
    amount_cents: int
    reason: str
    created_at: datetime


class PhoneOrder(BaseModel):
    order_id: UUID
    order_number: int
    status: str
    created_at: datetime
    customer_name: str
    phone: str | None
    phone_verified: bool
    subtotal_cents: int
    discount_cents: int
    discount_code: str | None
    tip_cents: int
    total_cents: int
    refunded_cents: int
    accept_state: str
    scheduled_for: datetime | None
    lines: list[LineOut]
    refunds: list[RefundOut]


class PhoneOrderList(BaseModel):
    currency: str
    items: list[PhoneOrder]


class DeclineBody(BaseModel):
    reason: str = Field(default="", max_length=120)


class WaiterBody(BaseModel):
    bill: bool = False
    branch_id: UUID | None = None
    table_label: str = Field(min_length=1, max_length=20)


class WaiterCallOut(BaseModel):
    bill: bool = False
    branch_id: UUID | None = None
    id: UUID
    table_label: str
    created_at: datetime
    order_number: int | None = None


class WaiterCallList(BaseModel):
    items: list[WaiterCallOut]


class WaiterAck(BaseModel):
    already: bool


class PhoneCodeBody(BaseModel):
    phone: str = Field(min_length=6, max_length=24)


class PhoneVerifyBody(PhoneCodeBody):
    code: str = Field(min_length=4, max_length=8)


class PhoneToken(BaseModel):
    phone: str
    token: str
