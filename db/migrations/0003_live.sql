-- ---------------------------------------------------------------------------
-- 0003 — Live tracking: vendor sessions + position pings
--
-- Session freshness is NOT stored. The `vendor_live` view derives it from
-- `last_ping_at`, `ended_at` and `expected_close_at` so the label can never
-- drift from the raw ping data (PRD §6.2, BR2/BR9).
-- ---------------------------------------------------------------------------

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'session_end_reason') THEN
    CREATE TYPE session_end_reason AS ENUM ('manual', 'auto_close', 'cap_12h', 'system');
  END IF;
END
$$;

CREATE TABLE IF NOT EXISTS vendor_sessions (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  vendor_id         uuid NOT NULL REFERENCES vendor_profiles (id) ON DELETE CASCADE,
  position          geography(Point, 4326) NOT NULL,
  accuracy_m        real,
  area_radius_m     integer,
  landmark          text,
  started_at        timestamptz NOT NULL DEFAULT now(),
  expected_close_at timestamptz,
  ended_at          timestamptz,
  end_reason        session_end_reason,
  last_ping_at      timestamptz NOT NULL DEFAULT now(),
  battery_level     smallint,
  visibility        text,
  created_at        timestamptz NOT NULL DEFAULT now()
);

-- BR10: at most one open session per vendor.
CREATE UNIQUE INDEX IF NOT EXISTS vendor_sessions_one_active_key
  ON vendor_sessions (vendor_id) WHERE ended_at IS NULL;
CREATE INDEX IF NOT EXISTS vendor_sessions_vendor_ended_idx
  ON vendor_sessions (vendor_id, ended_at);
CREATE INDEX IF NOT EXISTS vendor_sessions_last_ping_idx
  ON vendor_sessions (last_ping_at);
CREATE INDEX IF NOT EXISTS vendor_sessions_position_gix
  ON vendor_sessions USING GIST (position);

-- Short-lived trail (72 h retention, PRD BR7).
CREATE TABLE IF NOT EXISTS location_pings (
  id            bigserial PRIMARY KEY,
  session_id    uuid NOT NULL REFERENCES vendor_sessions (id) ON DELETE CASCADE,
  position      geography(Point, 4326) NOT NULL,
  accuracy_m    real,
  battery_level smallint,
  recorded_at   timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS location_pings_session_recorded_idx
  ON location_pings (session_id, recorded_at DESC);
CREATE INDEX IF NOT EXISTS location_pings_recorded_idx ON location_pings (recorded_at);
CREATE INDEX IF NOT EXISTS location_pings_position_gix
  ON location_pings USING GIST (position);

-- Single source of truth for the freshness label. Consumers read `state` and
-- `age_seconds` instead of maintaining a status column.
CREATE OR REPLACE VIEW vendor_live AS
SELECT
  s.*,
  CASE
    WHEN s.ended_at IS NOT NULL THEN 'closed'
    WHEN s.expected_close_at IS NOT NULL AND now() >= s.expected_close_at THEN 'closed'
    WHEN now() - s.started_at >= interval '12 hours' THEN 'closed'
    WHEN now() - s.last_ping_at <= interval '2 minutes' THEN 'live'
    WHEN now() - s.last_ping_at <= interval '15 minutes' THEN 'last_known'
    ELSE 'inactive'
  END AS state,
  GREATEST(0, EXTRACT(EPOCH FROM (now() - s.last_ping_at)))::int AS age_seconds
FROM vendor_sessions s;
