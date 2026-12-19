-- ---------------------------------------------------------------------------
-- 0011 — Vendor session follow mode and movement indicator
--
-- Adds:
-- - position_mode: 'auto' (public pin follows GPS) or 'manual' (locked by vendor)
-- - movement: customer-facing movement indicator derived from ping speed/distance
-- - speed_mps: last reported speed in meters/second (nullable)
-- ---------------------------------------------------------------------------

ALTER TABLE vendor_sessions
  ADD COLUMN IF NOT EXISTS position_mode text NOT NULL DEFAULT 'auto'
    CONSTRAINT vendor_sessions_position_mode_check CHECK (position_mode IN ('auto', 'manual')),
  ADD COLUMN IF NOT EXISTS movement text NOT NULL DEFAULT 'unknown'
    CONSTRAINT vendor_sessions_movement_check CHECK (movement IN ('moving', 'stopped', 'unknown')),
  ADD COLUMN IF NOT EXISTS speed_mps real;

-- Existing sessions keep auto mode so live tracking keeps working.
UPDATE vendor_sessions
SET position_mode = 'auto'
WHERE position_mode IS NULL;
