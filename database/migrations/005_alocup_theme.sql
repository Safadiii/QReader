-- New cafés start on the alocup look (burgundy and baby blue) for the guest's order page.
-- Existing cafés keep the theme they have; they can pick "alocup" in Dashboard > Settings.
-- Safe to run more than once:
--   psql "$DATABASE_URL" -f database/migrations/005_alocup_theme.sql
ALTER TABLE store_settings ALTER COLUMN theme SET DEFAULT 'alocup';
