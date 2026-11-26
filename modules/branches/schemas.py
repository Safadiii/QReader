import re
from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, Field, field_validator

Mode = Literal["cashier", "queue", "whatsapp"]
DeviceKind = Literal["display", "waiting"]


class DeviceBody(BaseModel):
    name: str = Field(min_length=1, max_length=80)
    kind: DeviceKind

    @field_validator("name")
    @classmethod
    def _name(cls, v: str) -> str:
        return " ".join(v.split())


class DeviceOut(BaseModel):
    id: UUID
    name: str
    kind: DeviceKind
    token: str


class BranchBody(BaseModel):
    name: str = Field(min_length=1, max_length=80)
    mode: Mode = "cashier"
    # International digits, with or without "+". Only used for the WhatsApp mode.
    whatsapp_number: str | None = None

    @field_validator("name")
    @classmethod
    def _name(cls, v: str) -> str:
        return " ".join(v.split())

    @field_validator("whatsapp_number")
    @classmethod
    def _wa(cls, v: str | None) -> str | None:
        if v is None or not v.strip():
            return None
        digits = re.sub(r"[\s().+-]", "", v)
        if not digits.isdigit() or not 8 <= len(digits) <= 15 or digits.startswith("0"):
            raise ValueError("Enter the WhatsApp number with its country code, e.g. 961 3 123 456.")
        return digits


class BranchOut(BaseModel):
    id: UUID
    name: str
    mode: Mode
    whatsapp_number: str | None
    token: str
    is_active: bool
    created_at: datetime
    devices: list[DeviceOut]


class PublicBranch(BaseModel):
    """What the customer's phone needs before it takes a queue number."""

    store_id: UUID
    store_name: str
    name: str
    mode: Mode
    whatsapp_number: str | None


class QueueTicket(BaseModel):
    token: str  # the order's tracking token: /track/{token}
    order_number: int
