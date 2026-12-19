ALTER TABLE menu_items ADD COLUMN IF NOT EXISTS catalog jsonb NOT NULL DEFAULT '{}';
ALTER TABLE order_items ADD COLUMN IF NOT EXISTS customization text NOT NULL DEFAULT '';
ALTER TABLE waiter_calls ADD COLUMN IF NOT EXISTS branch_id uuid REFERENCES branches(id) ON DELETE SET NULL;
ALTER TABLE waiter_calls ADD COLUMN IF NOT EXISTS bill boolean NOT NULL DEFAULT false;
ALTER TABLE mobile_order_settings ADD COLUMN IF NOT EXISTS paused_until timestamptz;
CREATE TABLE IF NOT EXISTS menu_visits (
    store_id uuid REFERENCES stores(id) ON DELETE CASCADE,
    day date NOT NULL, visitor uuid NOT NULL,
    PRIMARY KEY (store_id, day, visitor)
);
