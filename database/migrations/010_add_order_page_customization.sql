-- Run against the existing QReader PostgreSQL database before deploying the new model.
BEGIN;

ALTER TABLE store_settings
    ADD COLUMN IF NOT EXISTS background_color VARCHAR(7),
    ADD COLUMN IF NOT EXISTS show_animated_logo BOOLEAN NOT NULL DEFAULT TRUE;

COMMIT;
