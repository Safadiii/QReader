CREATE TABLE IF NOT EXISTS loyalty_entries (
 id serial PRIMARY KEY, store_id uuid NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
 reference text, detail jsonb NOT NULL, UNIQUE(store_id,reference)
);
CREATE INDEX IF NOT EXISTS ix_loyalty_history ON loyalty_entries(store_id,id);
CREATE TABLE IF NOT EXISTS loyalty_jobs (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 store_id uuid NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
 code varchar(8) NOT NULL, channel varchar(12) NOT NULL, payload jsonb NOT NULL,
 attempts integer NOT NULL, status varchar(12) NOT NULL, due timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS ix_loyalty_jobs_due ON loyalty_jobs(due);
