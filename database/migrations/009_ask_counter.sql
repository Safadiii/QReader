-- Whether customers who ordered at the counter are also asked how they want it (collect / car / table).
-- Off by default: counter customers just collect. Safe to run more than once:
--   psql "$DATABASE_URL" -f database/migrations/009_ask_counter.sql
ALTER TABLE mobile_order_settings ADD COLUMN IF NOT EXISTS ask_counter BOOLEAN NOT NULL DEFAULT FALSE;
