# SCHEMA FOR DATABASE TABLES AND RELATIONSHIPS

import uuid
from datetime import date, datetime


from sqlalchemy import (
    Boolean,
    CheckConstraint,
    Date,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    LargeBinary,
    String,
    Text,
    UniqueConstraint,
    text,
)
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, relationship


from enum import Enum
from sqlalchemy import Enum as SQLEnum

# Allowed application values (persisted as lowercase PostgreSQL enum labels).
class UserRole(str, Enum):
    OWNER = "owner"      # one per store: sees and does everything
    MANAGER = "manager"  # analytics, order page, settings, screens; adds and removes staff
    STAFF = "staff"      # orders and the screens only


class OrderStatus(str, Enum):
    PENDING = "pending"
    PREPARING = "preparing"
    READY = "ready"
    COLLECTED = "collected"
    CANCELLED = "cancelled"


class Platform(str, Enum):
    IOS = "ios"
    ANDROID = "android"


class NotificationProvider(str, Enum):
    APNS = "apns"
    WEB_PUSH = "web_push"


class APNsEnvironment(str, Enum):
    SANDBOX = "sandbox"
    PRODUCTION = "production"


class NotificationStatus(str, Enum):
    PENDING = "pending"
    SENT = "sent"
    FAILED = "failed"


class NotificationType(str, Enum):
    QUEUE_NEAR = "queue_near"
    ORDER_READY = "order_ready"
    ORDER_CANCELLED = "order_cancelled"

class Base(DeclarativeBase):
    pass


# Register each native PostgreSQL ENUM once, shared by every column using it.
# SQLAlchemy normally persists member names (e.g. "PENDING"); values_callable
# ensures PostgreSQL stores the actual values (e.g. "pending").
def enum_values(enum_class):
    return [member.value for member in enum_class]


user_role_enum = SQLEnum(
    UserRole, name="user_role_enum", values_callable=enum_values,
    metadata=Base.metadata, native_enum=True,
)
order_status_enum = SQLEnum(
    OrderStatus, name="order_status_enum", values_callable=enum_values,
    metadata=Base.metadata, native_enum=True,
)
platform_enum = SQLEnum(
    Platform, name="platform_enum", values_callable=enum_values,
    metadata=Base.metadata, native_enum=True,
)
notification_provider_enum = SQLEnum(
    NotificationProvider, name="notification_provider_enum",
    values_callable=enum_values, metadata=Base.metadata, native_enum=True,
)
apns_environment_enum = SQLEnum(
    APNsEnvironment, name="apns_environment_enum",
    values_callable=enum_values, metadata=Base.metadata, native_enum=True,
)
notification_status_enum = SQLEnum(
    NotificationStatus, name="notification_status_enum",
    values_callable=enum_values, metadata=Base.metadata, native_enum=True,
)
notification_type_enum = SQLEnum(
    NotificationType, name="notification_type_enum",
    values_callable=enum_values, metadata=Base.metadata, native_enum=True,
)


class Store(Base):
    __tablename__ = "stores"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()")
    )
    name: Mapped[str] = mapped_column(String(150), nullable=False)
    address: Mapped[str | None] = mapped_column(Text, nullable=True)
    timezone: Mapped[str] = mapped_column(
        String(64), nullable=False, server_default=text("'Asia/Beirut'")
    )
    # Unguessable tokens for the iPad (customer QR) and TV (waiting) links; no sign-in needed.
    display_token: Mapped[str | None] = mapped_column(String(64), unique=True)
    waiting_token: Mapped[str | None] = mapped_column(String(64), unique=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=text("NOW()")
    )
    # The plan this store pays for (or was given). See modules/billing/plans.py for what each plan includes.
    plan: Mapped[str] = mapped_column(String(16), nullable=False, server_default=text("'free'"))
    # Given by the alocup team for free (no billing): the plan above applies without a trial or payment.
    plan_comp: Mapped[bool] = mapped_column(Boolean, nullable=False, server_default=text("false"))
    # New stores try Pro until this moment, then fall back to `plan`.
    trial_ends_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    plan_updated_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    # An owner's "I want this plan" while online payment is not connected; the alocup team acts on it.
    plan_requested: Mapped[str | None] = mapped_column(String(16), nullable=True)
    plan_requested_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    # The owner's setup guide: steps skipped or confirmed by hand, and whether the guide is hidden.
    setup_state: Mapped[dict] = mapped_column(JSONB, nullable=False, server_default=text("'{}'::jsonb"))

    users: Mapped[list["User"]] = relationship(back_populates="store")
    orders: Mapped[list["Order"]] = relationship(back_populates="store")


class Branch(Base):
    """One physical location of a store, and how customers are served there."""

    __tablename__ = "branches"
    __table_args__ = (
        CheckConstraint("mode IN ('cashier', 'queue', 'whatsapp')", name="ck_branches_mode"),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()")
    )
    store_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("stores.id", ondelete="CASCADE"), nullable=False, index=True
    )
    name: Mapped[str] = mapped_column(String(80), nullable=False)
    # cashier: the till types the order number. queue: one QR at reception hands out numbers.
    # whatsapp: customers message the shop's WhatsApp number.
    mode: Mapped[str] = mapped_column(String(16), nullable=False, server_default=text("'cashier'"))
    whatsapp_number: Mapped[str | None] = mapped_column(String(20))
    # Unguessable token in the public queue / WhatsApp link.
    token: Mapped[str] = mapped_column(String(64), nullable=False, unique=True)
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, server_default=text("true"))
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=text("NOW()")
    )

    devices: Mapped[list["Device"]] = relationship(
        back_populates="branch", cascade="all, delete-orphan", order_by="Device.created_at"
    )


class Device(Base):
    """A screen at one branch (the iPad at the till or the TV). Its token is its link; no sign-in."""

    __tablename__ = "devices"
    __table_args__ = (CheckConstraint("kind IN ('display', 'waiting')", name="ck_devices_kind"),)

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()")
    )
    branch_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("branches.id", ondelete="CASCADE"), nullable=False, index=True
    )
    name: Mapped[str] = mapped_column(String(80), nullable=False)
    kind: Mapped[str] = mapped_column(String(16), nullable=False)
    token: Mapped[str] = mapped_column(String(64), nullable=False, unique=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=text("NOW()")
    )

    branch: Mapped["Branch"] = relationship(back_populates="devices")


class User(Base):
    __tablename__ = "users"
    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()")
    )
    store_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("stores.id"), nullable=False
    )
    name: Mapped[str] = mapped_column(String(150), nullable=False)
    # Staff sign in with their phone number, in international form: +9613123456.
    phone: Mapped[str] = mapped_column(String(20), nullable=False, unique=True)
    # This person's own dashboard language ("tr", "en", "ar"); None follows the browser.
    # Separate from the venue's guest language in store_settings.default_language.
    ui_language: Mapped[str | None] = mapped_column(String(8), nullable=True)
    email: Mapped[str | None] = mapped_column(String(255), unique=True)
    password_hash: Mapped[str] = mapped_column(Text, nullable=False)
    role: Mapped[UserRole] = mapped_column(user_role_enum, nullable=False)
    is_active: Mapped[bool] = mapped_column(
        Boolean, nullable=False, server_default=text("TRUE")
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=text("NOW()")
    )

    store: Mapped["Store"] = relationship(back_populates="users")
    created_orders: Mapped[list["Order"]] = relationship(
        back_populates="creator", foreign_keys="Order.created_by"
    )
    status_changes: Mapped[list["OrderStatusHistory"]] = relationship(
        back_populates="changed_by_user", foreign_keys="OrderStatusHistory.changed_by"
    )


class Order(Base):
    __tablename__ = "orders"
    __table_args__ = (
        # Numbers repeat across branches (each counts from 1) but never inside one branch on one day.
        # Orders with no branch share one counter, so the old behaviour is unchanged for them.
        Index(
            "uq_orders_store_branch_date_number",
            "store_id",
            text("COALESCE(branch_id, '00000000-0000-0000-0000-000000000000'::uuid)"),
            "order_date",
            "order_number",
            unique=True,
        ),
        CheckConstraint("order_number > 0", name="ck_orders_number_positive"),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()")
    )
    store_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("stores.id"), nullable=False
    )
    created_by: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    # Which branch took the order. Empty for orders from before branches existed.
    branch_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("branches.id", ondelete="SET NULL"), nullable=True, index=True
    )
    order_number: Mapped[int] = mapped_column(Integer, nullable=False)
    # Calculate this date using the store's timezone when creating an order.
    order_date: Mapped[date] = mapped_column(Date, nullable=False)
    status: Mapped[OrderStatus] = mapped_column(
        order_status_enum,
        nullable=False,
        default=OrderStatus.PENDING,
        server_default=text("'pending'"),
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=text("NOW()")
    )
    ready_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    completed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    # Set when the customer taps "I'm coming" on their phone after the order is ready.
    customer_coming_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    # Set when the customer opens their phone page while the order is ready (they saw the alert).
    customer_seen_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    retry_due_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    auto_ring_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    near_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    # Set each time staff tap "Ring again"; the customer's phone rings when it changes.
    ring_requested_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))

    store: Mapped["Store"] = relationship(back_populates="orders")
    creator: Mapped["User | None"] = relationship(
        back_populates="created_orders", foreign_keys=[created_by]
    )
    qr_code: Mapped["QRCode | None"] = relationship(
        back_populates="order", uselist=False
    )
    status_history: Mapped[list["OrderStatusHistory"]] = relationship(
        back_populates="order"
    )
    notification_subscriptions: Mapped[list["NotificationSubscription"]] = relationship(
        back_populates="order"
    )
    notifications: Mapped[list["Notification"]] = relationship(back_populates="order")

    @property
    def scanned_at(self) -> datetime | None:
        """When the customer scanned this order's QR, if they have."""
        return self.qr_code.scanned_at if self.qr_code else None


class QRCode(Base):
    __tablename__ = "qr_codes"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()")
    )
    order_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("orders.id"), nullable=False, unique=True
    )
    # Store a cryptographically random token, not the QR image or an order number.
    token: Mapped[str] = mapped_column(Text, nullable=False, unique=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=text("NOW()")
    )
    expires_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    revoked_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    # First time a customer opened the tracking link for the current token.
    scanned_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))

    order: Mapped["Order"] = relationship(back_populates="qr_code")


class OrderStatusHistory(Base):
    __tablename__ = "order_status_history"
    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()")
    )
    order_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("orders.id"), nullable=False
    )
    previous_status: Mapped[OrderStatus | None] = mapped_column(order_status_enum)
    new_status: Mapped[OrderStatus] = mapped_column(order_status_enum, nullable=False)
    changed_by: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL")
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=text("NOW()")
    )

    order: Mapped["Order"] = relationship(back_populates="status_history")
    changed_by_user: Mapped["User | None"] = relationship(
        back_populates="status_changes", foreign_keys=[changed_by]
    )
    notifications: Mapped[list["Notification"]] = relationship(
        back_populates="status_event"
    )


class NotificationSubscription(Base):
    __tablename__ = "notification_subscriptions"
    __table_args__ = (
        CheckConstraint(
            "("
            "  provider = 'apns' AND platform = 'ios' "
            "  AND device_token IS NOT NULL AND apns_environment IS NOT NULL "
            "  AND endpoint IS NULL AND p256dh IS NULL AND auth_secret IS NULL"
            ") OR ("
            "  provider = 'web_push' "
            "  AND endpoint IS NOT NULL AND p256dh IS NOT NULL AND auth_secret IS NOT NULL "
            "  AND device_token IS NULL AND apns_environment IS NULL"
            ")",
            name="ck_subscriptions_provider_credentials",
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()")
    )
    order_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("orders.id"), nullable=False
    )
    platform: Mapped[Platform] = mapped_column(platform_enum, nullable=False)
    provider: Mapped[NotificationProvider] = mapped_column(
        notification_provider_enum, nullable=False
    )

    # iOS App Clip / APNs
    device_token: Mapped[str | None] = mapped_column(Text)
    apns_environment: Mapped[APNsEnvironment | None] = mapped_column(
        apns_environment_enum
    )

    # Android browser / Web Push (can also support compatible iOS web clients)
    endpoint: Mapped[str | None] = mapped_column(Text)
    p256dh: Mapped[str | None] = mapped_column(Text)
    auth_secret: Mapped[str | None] = mapped_column(Text)

    is_active: Mapped[bool] = mapped_column(
        Boolean, nullable=False, server_default=text("TRUE")
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=text("NOW()")
    )
    expires_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))

    order: Mapped["Order"] = relationship(back_populates="notification_subscriptions")
    notifications: Mapped[list["Notification"]] = relationship(
        back_populates="subscription"
    )


class Notification(Base):
    __tablename__ = "notifications"
    __table_args__ = (
        UniqueConstraint(
            "status_event_id", "subscription_id", "type",
            name="uq_notifications_event_subscription_type",
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()")
    )
    order_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("orders.id"), nullable=False
    )
    subscription_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("notification_subscriptions.id", ondelete="SET NULL")
    )
    status_event_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("order_status_history.id")
    )
    type: Mapped[NotificationType] = mapped_column(
        notification_type_enum, nullable=False
    )
    status: Mapped[NotificationStatus] = mapped_column(
        notification_status_enum,
        nullable=False,
        default=NotificationStatus.PENDING,
        server_default=text("'pending'"),
    )
    error_message: Mapped[str | None] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=text("NOW()")
    )
    sent_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))

    order: Mapped["Order"] = relationship(back_populates="notifications")
    subscription: Mapped["NotificationSubscription | None"] = relationship(
        back_populates="notifications"
    )
    status_event: Mapped["OrderStatusHistory | None"] = relationship(
        back_populates="notifications"
    )


class StoreSettings(Base):
    """Per-store options: customer language, alert, ratings and order-page design."""
    __tablename__ = "store_settings"

    store_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("stores.id"), primary_key=True
    )
    default_language: Mapped[str] = mapped_column(String(2), nullable=False, server_default=text("'tr'"))

    # What the customer's phone plays and shows when the order is ready.
    alert_sound: Mapped[str] = mapped_column(String(16), nullable=False, server_default=text("'pager'"))
    alert_title_tr: Mapped[str | None] = mapped_column(String(120))
    alert_text_tr: Mapped[str | None] = mapped_column(String(200))
    alert_title_en: Mapped[str | None] = mapped_column(String(120))
    alert_text_en: Mapped[str | None] = mapped_column(String(200))

    # Rating after pickup; high ratings are pointed at the Google review link.
    ask_rating: Mapped[bool] = mapped_column(Boolean, nullable=False, server_default=text("TRUE"))
    google_min_stars: Mapped[int] = mapped_column(Integer, nullable=False, server_default=text("4"))
    google_review_url: Mapped[str | None] = mapped_column(Text)

    # Order page design.
    theme: Mapped[str] = mapped_column(String(16), nullable=False, server_default=text("'alocup'"))
    brand_color: Mapped[str | None] = mapped_column(String(7))
    card_color: Mapped[str | None] = mapped_column(String(7))
    number_color: Mapped[str | None] = mapped_column(String(7))
    background_color: Mapped[str | None] = mapped_column(String(7), nullable=True)
    show_animated_logo: Mapped[bool] = mapped_column(Boolean, nullable=False, server_default=text("TRUE"))
    links: Mapped[dict] = mapped_column(JSONB, nullable=False, server_default=text("'{}'::jsonb"))
    banner_url: Mapped[str | None] = mapped_column(Text)

    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=text("NOW()")
    )


class StoreAsset(Base):
    """An uploaded image for the order page (logo, background or banner)."""
    __tablename__ = "store_assets"
    __table_args__ = (UniqueConstraint("store_id", "kind", name="uq_store_assets_store_kind"),)

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()")
    )
    store_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("stores.id"), nullable=False
    )
    kind: Mapped[str] = mapped_column(String(16), nullable=False)
    content_type: Mapped[str] = mapped_column(String(64), nullable=False)
    data: Mapped[bytes] = mapped_column(LargeBinary, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=text("NOW()")
    )


class OrderRating(Base):
    """One star rating per order, left by the customer after pickup."""
    __tablename__ = "order_ratings"
    __table_args__ = (CheckConstraint("stars BETWEEN 1 AND 5", name="ck_order_ratings_stars"),)

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()")
    )
    order_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("orders.id"), nullable=False, unique=True
    )
    stars: Mapped[int] = mapped_column(Integer, nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=text("NOW()")
    )


class PagerFeedback(Base):
    __tablename__ = "pager_feedback"
    order_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("orders.id", ondelete="CASCADE"), primary_key=True)
    message: Mapped[str] = mapped_column(String(500))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=text("NOW()"))
    resolved_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    resolved_by: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"))


class PagerWhatsApp(Base):
    __tablename__ = "pager_whatsapp"
    order_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("orders.id", ondelete="CASCADE"), primary_key=True)
    phone: Mapped[str | None] = mapped_column(String(20))
    state: Mapped[str] = mapped_column(String(16))
    opted_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=text("NOW()"))
    attempted_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))


Index("ix_pager_due", Order.retry_due_at, postgresql_where=Order.retry_due_at.is_not(None))
Index("ix_pager_notes", Notification.order_id, Notification.created_at)
# Performance indexes. Unique constraints and primary keys create their own indexes.
Index("idx_orders_store_status", Order.store_id, Order.status)
Index("idx_orders_store_created", Order.store_id, Order.created_at.desc())
Index("idx_order_history_order", OrderStatusHistory.order_id, OrderStatusHistory.created_at.desc())
Index(
    "idx_subscriptions_order_active",
    NotificationSubscription.order_id,
    postgresql_where=NotificationSubscription.is_active.is_(True),
)
Index("idx_notifications_pending", Notification.created_at,
      postgresql_where=Notification.status == NotificationStatus.PENDING)
Index("idx_notifications_order", Notification.order_id, Notification.created_at.desc())
Index(
    "idx_apns_order_device",
    NotificationSubscription.order_id,
    NotificationSubscription.device_token,
    unique=True,
    postgresql_where=NotificationSubscription.provider == NotificationProvider.APNS,
)
Index(
    "idx_webpush_order_endpoint",
    NotificationSubscription.order_id,
    NotificationSubscription.endpoint,
    unique=True,
    postgresql_where=NotificationSubscription.provider == NotificationProvider.WEB_PUSH,
)


# ---------------------------------------------------------------------------
# Loyalty card: collect stamps, the next one is free.
# ---------------------------------------------------------------------------

class LoyaltyProgram(Base):
    """A store's stamp-card settings. One row per store, made the first time it is saved."""
    __tablename__ = "loyalty_programs"
    __table_args__ = (
        CheckConstraint("stamps_required BETWEEN 3 AND 30", name="ck_loyalty_stamps_range"),
    )

    store_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("stores.id"), primary_key=True
    )
    enabled: Mapped[bool] = mapped_column(Boolean, nullable=False, server_default=text("FALSE"))
    stamps_required: Mapped[int] = mapped_column(Integer, nullable=False, server_default=text("10"))
    reward_name: Mapped[str] = mapped_column(
        String(80), nullable=False, server_default=text("'Free coffee'")
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=text("NOW()")
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=text("NOW()")
    )


class LoyaltyEntry(Base):
    __tablename__ = "loyalty_entries"
    __table_args__ = (UniqueConstraint("store_id", "reference"), Index("ix_loyalty_history","store_id","id"))
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    store_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("stores.id", ondelete="CASCADE"))
    reference: Mapped[str | None] = mapped_column(Text)
    detail: Mapped[dict] = mapped_column(JSONB)


class LoyaltyJob(Base):
    __tablename__ = "loyalty_jobs"
    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()"))
    store_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("stores.id", ondelete="CASCADE"))
    code: Mapped[str] = mapped_column(String(8))
    channel: Mapped[str] = mapped_column(String(12))
    payload: Mapped[dict] = mapped_column(JSONB, default=dict)
    attempts: Mapped[int] = mapped_column(Integer, default=0)
    status: Mapped[str] = mapped_column(String(12), default="queued")
    due: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=text("NOW()"), index=True)


class LoyaltyBook(Base):
    __tablename__ = "loyalty_books"
    store_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("stores.id"), primary_key=True)
    data: Mapped[dict] = mapped_column(JSONB, nullable=False)


class OpeningStamps(Base):
    __tablename__ = "loyalty_opening_stamps"
    card_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("loyalty_cards.id"), primary_key=True)
    amount: Mapped[int] = mapped_column(Integer, nullable=False)


class LoyaltyCard(Base):
    """One customer's card at one store. The customer is a phone, known only by a secret it keeps."""
    __tablename__ = "loyalty_cards"
    __table_args__ = (
        UniqueConstraint("store_id", "owner_hash", name="uq_loyalty_cards_store_owner"),
        UniqueConstraint("store_id", "code", name="uq_loyalty_cards_store_code"),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()")
    )
    store_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("stores.id"), nullable=False
    )
    # sha256(store id + the phone's secret): the secret itself is never stored, and the
    # same phone has an unrelated-looking owner hash at every store.
    owner_hash: Mapped[str] = mapped_column(String(64), nullable=False)
    # What the cashier types or reads: 8 characters, no look-alikes (shown as K7F2-9QXM).
    code: Mapped[str] = mapped_column(String(8), nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=text("NOW()")
    )


class LoyaltyStamp(Base):
    """One stamp, tied to the order that earns it. It counts once the order is collected."""
    __tablename__ = "loyalty_stamps"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()")
    )
    card_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("loyalty_cards.id"), nullable=False
    )
    # Unique: an order can only ever give one stamp, to the first card that claimed it.
    order_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("orders.id"), nullable=False, unique=True
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=text("NOW()")
    )
    confirmed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))


class LoyaltyRedemption(Base):
    """A reward given out: it uses up `stamps_used` stamps."""
    __tablename__ = "loyalty_redemptions"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()")
    )
    card_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("loyalty_cards.id"), nullable=False
    )
    redeemed_by: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL")
    )
    order_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("orders.id", ondelete="SET NULL")
    )
    stamps_used: Mapped[int] = mapped_column(Integer, nullable=False)
    reward_name: Mapped[str] = mapped_column(String(80), nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=text("NOW()")
    )


class LoyaltyIdentity(Base):
    """A card saved to a phone number and a PIN, so stamps follow the customer to any phone."""
    __tablename__ = "loyalty_identities"
    __table_args__ = (UniqueConstraint("store_id", "phone", name="uq_loyalty_identities_store_phone"),)

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()")
    )
    store_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("stores.id"), nullable=False
    )
    card_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("loyalty_cards.id"), nullable=False, unique=True
    )
    # International form, +905551234567. The customer typed it; it is not verified by a message.
    phone: Mapped[str] = mapped_column(String(20), nullable=False)
    # salt$hash (scrypt) of the 4-digit PIN: the PIN is what stops someone else using the number.
    pin_hash: Mapped[str] = mapped_column(String(200), nullable=False)
    failed_attempts: Mapped[int] = mapped_column(Integer, nullable=False, server_default=text("0"))
    locked_until: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=text("NOW()")
    )


class GoogleWalletPass(Base):
    """Object issued to Google. Saving it to a device is a separate user action."""
    __tablename__ = "google_wallet_passes"
    serial: Mapped[str] = mapped_column(String(80), primary_key=True)


class WalletPass(Base):
    """When a stamp card's Apple Wallet pass last changed. The serial is "<store id>-<card code>"."""
    __tablename__ = "wallet_passes"

    serial: Mapped[str] = mapped_column(String(80), primary_key=True)
    changed_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=text("NOW()")
    )


class WalletRegistration(Base):
    """An iPhone that saved a pass to Wallet and wants to hear when it changes."""
    __tablename__ = "wallet_registrations"
    __table_args__ = (
        UniqueConstraint("device_library_id", "pass_type", "serial", name="uq_wallet_registrations"),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()")
    )
    device_library_id: Mapped[str] = mapped_column(String(64), nullable=False)
    pass_type: Mapped[str] = mapped_column(String(120), nullable=False)
    serial: Mapped[str] = mapped_column(String(80), nullable=False)
    push_token: Mapped[str] = mapped_column(String(200), nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=text("NOW()")
    )


Index("idx_wallet_registrations_serial", WalletRegistration.serial)


class WalletDesignRequest(Base):
    """A café asking the alocup team to design its own Apple Wallet logo. One open request per store."""
    __tablename__ = "wallet_design_requests"

    store_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("stores.id"), primary_key=True
    )
    note: Mapped[str] = mapped_column(String(500), nullable=False, server_default=text("''"))
    requested_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=text("NOW()")
    )
Index("idx_loyalty_cards_store", LoyaltyCard.store_id)
Index("idx_loyalty_stamps_card", LoyaltyStamp.card_id)
Index("idx_loyalty_redemptions_card", LoyaltyRedemption.card_id, LoyaltyRedemption.created_at.desc())


# ---------------------------------------------------------------------------
# Mobile orders and the digital menu.
# ---------------------------------------------------------------------------

class MobileOrderSettings(Base):
    """How customers may get an order that was placed from their phone. One row per store."""
    __tablename__ = "mobile_order_settings"
    paused_until: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))

    store_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("stores.id"), primary_key=True
    )
    enabled: Mapped[bool] = mapped_column(Boolean, nullable=False, server_default=text("FALSE"))
    collect_enabled: Mapped[bool] = mapped_column(Boolean, nullable=False, server_default=text("TRUE"))
    car_enabled: Mapped[bool] = mapped_column(Boolean, nullable=False, server_default=text("FALSE"))
    table_enabled: Mapped[bool] = mapped_column(Boolean, nullable=False, server_default=text("FALSE"))
    # Ask customers who ordered at the counter how they want it too (off: they just collect).
    ask_counter: Mapped[bool] = mapped_column(Boolean, nullable=False, server_default=text("FALSE"))
    # How many tables there are, to print a QR for each (0 = not set).
    table_count: Mapped[int] = mapped_column(Integer, nullable=False, server_default=text("0"))
    # "always", or "custom" with opens/closes as HH:MM in the store's timezone.
    hours_mode: Mapped[str] = mapped_column(String(10), nullable=False, server_default=text("'always'"))
    opens: Mapped[str] = mapped_column(String(5), nullable=False, server_default=text("'08:00'"))
    closes: Mapped[str] = mapped_column(String(5), nullable=False, server_default=text("'22:00'"))
    # "auto": phone orders go straight to the board. "manual": staff accept or decline each one first.
    accept_mode: Mapped[str] = mapped_column(String(8), nullable=False, server_default=text("'auto'"))
    tips_enabled: Mapped[bool] = mapped_column(Boolean, nullable=False, server_default=text("FALSE"))
    # Tip buttons as percentages, comma separated ("5,10,15").
    tip_options: Mapped[str] = mapped_column(String(30), nullable=False, server_default=text("'5,10,15'"))
    # Let guests pick a pickup time later today; the soonest is `schedule_lead_minutes` from now.
    schedule_enabled: Mapped[bool] = mapped_column(Boolean, nullable=False, server_default=text("FALSE"))
    schedule_lead_minutes: Mapped[int] = mapped_column(Integer, nullable=False, server_default=text("15"))
    # Guests must confirm their phone number with a WhatsApp code before they can order.
    verify_phone: Mapped[bool] = mapped_column(Boolean, nullable=False, server_default=text("FALSE"))
    # A "Call a waiter" button for guests at a table.
    waiter_enabled: Mapped[bool] = mapped_column(Boolean, nullable=False, server_default=text("FALSE"))
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=text("NOW()")
    )


class OrderDelivery(Base):
    """Where the customer wants one order brought: they collect, the car, or the table."""
    __tablename__ = "order_deliveries"

    order_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("orders.id", ondelete="CASCADE"), primary_key=True
    )
    store_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("stores.id"), nullable=False
    )
    mode: Mapped[str] = mapped_column(String(10), nullable=False)  # collect | car | table
    car_plate: Mapped[str | None] = mapped_column(String(12))
    car_note: Mapped[str | None] = mapped_column(String(60))  # "by the tree"
    car_color: Mapped[str | None] = mapped_column(String(20))  # a key from the colour list
    car_model: Mapped[str | None] = mapped_column(String(40))  # "Renault Clio"
    table_label: Mapped[str | None] = mapped_column(String(20))
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=text("NOW()")
    )

    __table_args__ = (Index("ix_order_deliveries_store", "store_id"),)


class MenuVisit(Base):
    __tablename__ = "menu_visits"
    store_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("stores.id", ondelete="CASCADE"), primary_key=True)
    day: Mapped[date] = mapped_column(Date, primary_key=True)
    visitor: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True)


class MenuSettings(Base):
    __tablename__ = "menu_settings"

    store_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("stores.id"), primary_key=True
    )
    enabled: Mapped[bool] = mapped_column(Boolean, nullable=False, server_default=text("FALSE"))
    currency: Mapped[str] = mapped_column(String(4), nullable=False, server_default=text("'₺'"))
    note: Mapped[str] = mapped_column(String(200), nullable=False, server_default=text("''"))


class MenuItem(Base):
    __tablename__ = "menu_items"
    catalog: Mapped[dict] = mapped_column(JSONB, nullable=False, server_default=text("'{}'::jsonb"))
    __table_args__ = (
        CheckConstraint("price_cents >= 0", name="ck_menu_price"),
        Index("ix_menu_items_store", "store_id", "position"),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()")
    )
    store_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("stores.id"), nullable=False
    )
    category: Mapped[str] = mapped_column(String(40), nullable=False, server_default=text("''"))
    name: Mapped[str] = mapped_column(String(80), nullable=False)
    description: Mapped[str] = mapped_column(String(200), nullable=False, server_default=text("''"))
    price_cents: Mapped[int] = mapped_column(Integer, nullable=False, server_default=text("0"))
    available: Mapped[bool] = mapped_column(Boolean, nullable=False, server_default=text("TRUE"))
    position: Mapped[int] = mapped_column(Integer, nullable=False, server_default=text("0"))


class MobileOrder(Base):
    """An order a customer placed from the menu on their phone (cashier orders have no row here)."""
    __tablename__ = "mobile_orders"

    order_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("orders.id", ondelete="CASCADE"), primary_key=True
    )
    store_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("stores.id"), nullable=False
    )
    customer_name: Mapped[str] = mapped_column(String(40), nullable=False, server_default=text("''"))
    note: Mapped[str] = mapped_column(String(200), nullable=False, server_default=text("''"))
    # What the guest pays: subtotal - discount + tip. (Older rows only have total_cents.)
    total_cents: Mapped[int] = mapped_column(Integer, nullable=False, server_default=text("0"))
    subtotal_cents: Mapped[int] = mapped_column(Integer, nullable=False, server_default=text("0"))
    discount_cents: Mapped[int] = mapped_column(Integer, nullable=False, server_default=text("0"))
    discount_code: Mapped[str | None] = mapped_column(String(24))
    tip_cents: Mapped[int] = mapped_column(Integer, nullable=False, server_default=text("0"))
    # Set when the guest picked a pickup time later today.
    scheduled_for: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    # "accepted" (the default), "awaiting" (manual acceptance, staff have not answered), "declined".
    accept_state: Mapped[str] = mapped_column(String(10), nullable=False, server_default=text("'accepted'"))
    decline_reason: Mapped[str] = mapped_column(String(120), nullable=False, server_default=text("''"))
    phone: Mapped[str | None] = mapped_column(String(20))
    phone_verified: Mapped[bool] = mapped_column(Boolean, nullable=False, server_default=text("FALSE"))
    # Money given back so far. Always <= total_cents.
    refunded_cents: Mapped[int] = mapped_column(Integer, nullable=False, server_default=text("0"))


class DiscountCode(Base):
    """A code a guest types at the menu: a percentage or a fixed amount off the items."""
    __tablename__ = "discount_codes"
    __table_args__ = (
        UniqueConstraint("store_id", "code", name="uq_discount_store_code"),
        CheckConstraint("value > 0", name="ck_discount_value"),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()")
    )
    store_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("stores.id"), nullable=False, index=True
    )
    code: Mapped[str] = mapped_column(String(24), nullable=False)  # stored upper-case
    kind: Mapped[str] = mapped_column(String(8), nullable=False)  # percent | fixed
    value: Mapped[int] = mapped_column(Integer, nullable=False)  # percent (1-100) or cents
    min_cents: Mapped[int] = mapped_column(Integer, nullable=False, server_default=text("0"))
    max_uses: Mapped[int | None] = mapped_column(Integer)  # empty = unlimited
    uses: Mapped[int] = mapped_column(Integer, nullable=False, server_default=text("0"))
    expires_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    active: Mapped[bool] = mapped_column(Boolean, nullable=False, server_default=text("TRUE"))
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=text("NOW()")
    )


class OrderRefund(Base):
    """Money given back on a phone order. The app records it; the café pays it back itself."""
    __tablename__ = "order_refunds"
    __table_args__ = (CheckConstraint("amount_cents > 0", name="ck_refund_amount"),)

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()")
    )
    order_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("orders.id", ondelete="CASCADE"), nullable=False, index=True
    )
    store_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("stores.id"), nullable=False, index=True
    )
    amount_cents: Mapped[int] = mapped_column(Integer, nullable=False)
    reason: Mapped[str] = mapped_column(String(120), nullable=False, server_default=text("''"))
    created_by: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL")
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=text("NOW()")
    )


class WaiterCall(Base):
    """A guest at a table asked for a waiter. Open until staff mark it done."""
    __tablename__ = "waiter_calls"
    bill: Mapped[bool] = mapped_column(Boolean, server_default=text("FALSE"))
    branch_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("branches.id", ondelete="SET NULL"))
    __table_args__ = (Index("ix_waiter_open", "store_id", "resolved_at"),)

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()")
    )
    store_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("stores.id"), nullable=False
    )
    table_label: Mapped[str] = mapped_column(String(20), nullable=False)
    order_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("orders.id", ondelete="SET NULL")
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=text("NOW()")
    )
    resolved_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    resolved_by: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL")
    )


class PhoneCode(Base):
    """A code sent to a guest's WhatsApp to prove their number before ordering (hash only)."""
    __tablename__ = "phone_codes"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()")
    )
    store_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("stores.id"), nullable=False
    )
    phone: Mapped[str] = mapped_column(String(20), nullable=False, index=True)
    code_hash: Mapped[str] = mapped_column(String(64), nullable=False)
    attempts: Mapped[int] = mapped_column(Integer, nullable=False, server_default=text("0"))
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    used_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=text("NOW()")
    )


class OrderItem(Base):
    __tablename__ = "order_items"
    customization: Mapped[str] = mapped_column(String, nullable=False, server_default=text("''"))
    __table_args__ = (CheckConstraint("qty BETWEEN 1 AND 20", name="ck_order_items_qty"),)

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()")
    )
    order_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("orders.id", ondelete="CASCADE"), nullable=False, index=True
    )
    name: Mapped[str] = mapped_column(String(80), nullable=False)
    qty: Mapped[int] = mapped_column(Integer, nullable=False)
    unit_cents: Mapped[int] = mapped_column(Integer, nullable=False)


class MenuPhoto(Base):
    """A photo of a menu item. Keyed by the item's id, with no foreign key: saving the menu
    re-creates its rows, and the photos must survive that."""
    __tablename__ = "menu_photos"

    item_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True)
    store_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("stores.id"), nullable=False, index=True
    )
    content_type: Mapped[str] = mapped_column(String(64), nullable=False)
    data: Mapped[bytes] = mapped_column(LargeBinary, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=text("NOW()")
    )


class LoginCode(Base):
    """A one-time sign-in code sent on WhatsApp. Only its hash is kept; it expires fast and counts wrong tries."""
    __tablename__ = "login_codes"
    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()")
    )
    phone: Mapped[str] = mapped_column(String(20), nullable=False, index=True)
    code_hash: Mapped[str] = mapped_column(String(64), nullable=False)
    attempts: Mapped[int] = mapped_column(Integer, nullable=False, server_default=text("0"))
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    used_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=text("NOW()")
    )
