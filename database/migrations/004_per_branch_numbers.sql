-- Order numbers count separately in each branch.
-- Old rule: one number per store per day. New rule: one number per branch per day
-- (orders with no branch still share one counter). Safe to run more than once:
--   psql "$DATABASE_URL" -f database/migrations/004_per_branch_numbers.sql
ALTER TABLE orders DROP CONSTRAINT IF EXISTS uq_orders_store_date_number;
CREATE UNIQUE INDEX IF NOT EXISTS uq_orders_store_branch_date_number
    ON orders (store_id, COALESCE(branch_id, '00000000-0000-0000-0000-000000000000'::uuid), order_date, order_number);
