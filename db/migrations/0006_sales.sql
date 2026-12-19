-- ---------------------------------------------------------------------------
-- 0006 — Sales notes
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS sales_entries (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  vendor_id   uuid NOT NULL REFERENCES vendor_profiles (id) ON DELETE CASCADE,
  session_id  uuid REFERENCES vendor_sessions (id) ON DELETE SET NULL,
  -- Rupiah with sen.
  amount      numeric(12, 2) NOT NULL,
  quantity    integer NOT NULL DEFAULT 0,
  note        text,
  recorded_at timestamptz NOT NULL DEFAULT now(),
  -- Client-generated idempotency key for offline retries.
  client_uuid uuid NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS sales_entries_vendor_client_key
  ON sales_entries (vendor_id, client_uuid);
CREATE INDEX IF NOT EXISTS sales_entries_vendor_recorded_idx
  ON sales_entries (vendor_id, recorded_at DESC);
