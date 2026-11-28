-- The owner's setup guide (skipped / confirmed steps, hidden or not). Safe to run more than once:
--   psql "$DATABASE_URL" -f database/migrations/007_setup_state.sql
ALTER TABLE stores ADD COLUMN IF NOT EXISTS setup_state JSONB NOT NULL DEFAULT '{}'::jsonb;
