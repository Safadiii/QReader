-- Branches (locations), their screens, and which branch took an order.
-- Safe to run more than once:
--   psql "$DATABASE_URL" -f database/migrations/003_branches.sql
-- (python -m database.init_db also creates the two new tables; only the orders column needs this file.)
CREATE TABLE IF NOT EXISTS branches (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    store_id UUID NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
    name VARCHAR(80) NOT NULL,
    mode VARCHAR(16) NOT NULL DEFAULT 'cashier',
    whatsapp_number VARCHAR(20),
    token VARCHAR(64) NOT NULL UNIQUE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT ck_branches_mode CHECK (mode IN ('cashier', 'queue', 'whatsapp'))
);
CREATE INDEX IF NOT EXISTS ix_branches_store_id ON branches (store_id);

CREATE TABLE IF NOT EXISTS devices (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    branch_id UUID NOT NULL REFERENCES branches(id) ON DELETE CASCADE,
    name VARCHAR(80) NOT NULL,
    kind VARCHAR(16) NOT NULL,
    token VARCHAR(64) NOT NULL UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT ck_devices_kind CHECK (kind IN ('display', 'waiting'))
);
CREATE INDEX IF NOT EXISTS ix_devices_branch_id ON devices (branch_id);

ALTER TABLE orders ADD COLUMN IF NOT EXISTS branch_id UUID REFERENCES branches(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS ix_orders_branch_id ON orders (branch_id);
