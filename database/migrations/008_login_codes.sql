-- One-time sign-in codes sent on WhatsApp. Only a hash of the code is stored. Safe to run more than once:
--   psql "$DATABASE_URL" -f database/migrations/008_login_codes.sql
CREATE TABLE IF NOT EXISTS login_codes (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    phone      VARCHAR(20) NOT NULL,
    code_hash  VARCHAR(64) NOT NULL,
    attempts   INTEGER NOT NULL DEFAULT 0,
    expires_at TIMESTAMPTZ NOT NULL,
    used_at    TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS login_codes_phone_idx ON login_codes (phone, created_at DESC);
