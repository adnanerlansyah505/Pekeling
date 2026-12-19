-- ---------------------------------------------------------------------------
-- 0010 — Selling mode adjustments
--
-- Product decision: vendors may start anytime; hard cap is 18 hours.
-- Replaces the freshness view so DB-side consumers match domain/repository.
-- ---------------------------------------------------------------------------

CREATE OR REPLACE VIEW vendor_live AS
SELECT
  s.*,
  CASE
    WHEN s.ended_at IS NOT NULL THEN 'closed'
    WHEN s.expected_close_at IS NOT NULL AND now() >= s.expected_close_at THEN 'closed'
    WHEN now() - s.started_at >= interval '18 hours' THEN 'closed'
    WHEN now() - s.last_ping_at <= interval '2 minutes' THEN 'live'
    WHEN now() - s.last_ping_at <= interval '15 minutes' THEN 'last_known'
    ELSE 'inactive'
  END AS state,
  GREATEST(0, EXTRACT(EPOCH FROM (now() - s.last_ping_at)))::int AS age_seconds
FROM vendor_sessions s;
