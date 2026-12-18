-- Apply before the API update. Existing tickets do not get retroactive reminders.
ALTER TYPE notification_type_enum ADD VALUE IF NOT EXISTS 'queue_near';
ALTER TABLE orders ADD COLUMN IF NOT EXISTS retry_due_at timestamptz,
  ADD COLUMN IF NOT EXISTS auto_ring_at timestamptz,
  ADD COLUMN IF NOT EXISTS near_at timestamptz;
CREATE INDEX IF NOT EXISTS ix_pager_due ON orders(retry_due_at) WHERE retry_due_at IS NOT NULL;
CREATE INDEX IF NOT EXISTS ix_pager_notes ON notifications(order_id, created_at);
CREATE TABLE IF NOT EXISTS pager_feedback (
  order_id uuid PRIMARY KEY REFERENCES orders(id) ON DELETE CASCADE,
  message varchar(500) NOT NULL, created_at timestamptz NOT NULL DEFAULT now(),
  resolved_at timestamptz, resolved_by uuid REFERENCES users(id) ON DELETE SET NULL
);
CREATE TABLE IF NOT EXISTS pager_whatsapp (
  order_id uuid PRIMARY KEY REFERENCES orders(id) ON DELETE CASCADE,
  phone varchar(20), state varchar(16) NOT NULL, opted_at timestamptz NOT NULL DEFAULT now(),
  attempted_at timestamptz
);
