-- Complete mobile ordering: discounts, tips, scheduled pickup, acceptance, refunds, waiter calls,
-- phone verification. Apply before the API update. New tables are also created by init_db.
ALTER TABLE mobile_order_settings
  ADD COLUMN IF NOT EXISTS accept_mode varchar(8) NOT NULL DEFAULT 'auto',
  ADD COLUMN IF NOT EXISTS tips_enabled boolean NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS tip_options varchar(30) NOT NULL DEFAULT '5,10,15',
  ADD COLUMN IF NOT EXISTS schedule_enabled boolean NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS schedule_lead_minutes integer NOT NULL DEFAULT 15,
  ADD COLUMN IF NOT EXISTS verify_phone boolean NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS waiter_enabled boolean NOT NULL DEFAULT FALSE;

ALTER TABLE mobile_orders
  ADD COLUMN IF NOT EXISTS subtotal_cents integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS discount_cents integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS discount_code varchar(24),
  ADD COLUMN IF NOT EXISTS tip_cents integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS scheduled_for timestamptz,
  ADD COLUMN IF NOT EXISTS accept_state varchar(10) NOT NULL DEFAULT 'accepted',
  ADD COLUMN IF NOT EXISTS decline_reason varchar(120) NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS phone varchar(20),
  ADD COLUMN IF NOT EXISTS phone_verified boolean NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS refunded_cents integer NOT NULL DEFAULT 0;
-- Orders placed before this change: their subtotal is what they paid.
UPDATE mobile_orders SET subtotal_cents = total_cents WHERE subtotal_cents = 0 AND total_cents > 0;

CREATE TABLE IF NOT EXISTS discount_codes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id uuid NOT NULL REFERENCES stores(id),
  code varchar(24) NOT NULL, kind varchar(8) NOT NULL, value integer NOT NULL CHECK (value > 0),
  min_cents integer NOT NULL DEFAULT 0, max_uses integer, uses integer NOT NULL DEFAULT 0,
  expires_at timestamptz, active boolean NOT NULL DEFAULT TRUE,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_discount_store_code UNIQUE (store_id, code)
);
CREATE INDEX IF NOT EXISTS ix_discount_codes_store_id ON discount_codes(store_id);

CREATE TABLE IF NOT EXISTS order_refunds (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  store_id uuid NOT NULL REFERENCES stores(id),
  amount_cents integer NOT NULL CHECK (amount_cents > 0),
  reason varchar(120) NOT NULL DEFAULT '',
  created_by uuid REFERENCES users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS ix_order_refunds_order_id ON order_refunds(order_id);
CREATE INDEX IF NOT EXISTS ix_order_refunds_store_id ON order_refunds(store_id);

CREATE TABLE IF NOT EXISTS waiter_calls (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id uuid NOT NULL REFERENCES stores(id),
  table_label varchar(20) NOT NULL,
  order_id uuid REFERENCES orders(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  resolved_at timestamptz,
  resolved_by uuid REFERENCES users(id) ON DELETE SET NULL
);
CREATE INDEX IF NOT EXISTS ix_waiter_open ON waiter_calls(store_id, resolved_at);

CREATE TABLE IF NOT EXISTS phone_codes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id uuid NOT NULL REFERENCES stores(id),
  phone varchar(20) NOT NULL, code_hash varchar(64) NOT NULL,
  attempts integer NOT NULL DEFAULT 0, expires_at timestamptz NOT NULL,
  used_at timestamptz, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS ix_phone_codes_phone ON phone_codes(phone);
