-- Plans per store, and each staff member's own dashboard language.
-- Safe to run more than once:
--   psql "$DATABASE_URL" -f database/migrations/006_plans_and_staff_language.sql
ALTER TABLE stores ADD COLUMN IF NOT EXISTS plan VARCHAR(16) NOT NULL DEFAULT 'free';
ALTER TABLE stores ADD COLUMN IF NOT EXISTS plan_comp BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE stores ADD COLUMN IF NOT EXISTS trial_ends_at TIMESTAMPTZ;
ALTER TABLE stores ADD COLUMN IF NOT EXISTS plan_updated_at TIMESTAMPTZ;
ALTER TABLE stores ADD COLUMN IF NOT EXISTS plan_requested VARCHAR(16);
ALTER TABLE stores ADD COLUMN IF NOT EXISTS plan_requested_at TIMESTAMPTZ;
ALTER TABLE users ADD COLUMN IF NOT EXISTS ui_language VARCHAR(8);

-- Stores that existed before plans keep every feature: Pro, given by the alocup team.
-- plan_updated_at marks a store as handled, so running this again changes nothing.
UPDATE stores SET plan = 'pro', plan_comp = TRUE, plan_updated_at = NOW() WHERE plan_updated_at IS NULL;
