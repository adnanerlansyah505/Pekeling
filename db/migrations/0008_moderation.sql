-- ---------------------------------------------------------------------------
-- 0008 — Moderation
--
-- A single `reports` table covers reviews, messages, vendors and users.
-- There is intentionally no separate `review_reports`.
-- ---------------------------------------------------------------------------

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'report_status') THEN
    CREATE TYPE report_status AS ENUM ('open', 'reviewing', 'resolved', 'dismissed');
  END IF;
END
$$;

CREATE TABLE IF NOT EXISTS reports (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id  uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  -- review | message | vendor | user
  target_type  text NOT NULL,
  target_id    uuid NOT NULL,
  reason       text NOT NULL,
  note         text,
  status       report_status NOT NULL DEFAULT 'open',
  resolved_by  uuid REFERENCES users (id) ON DELETE SET NULL,
  resolved_at  timestamptz,
  created_at   timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS reports_reporter_target_key
  ON reports (reporter_id, target_type, target_id);
CREATE INDEX IF NOT EXISTS reports_status_created_idx
  ON reports (status, created_at DESC);

CREATE TABLE IF NOT EXISTS admin_audit_log (
  id          bigserial PRIMARY KEY,
  admin_id    uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  action      text NOT NULL,
  target_type text,
  target_id   text,
  metadata    jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS admin_audit_log_admin_created_idx
  ON admin_audit_log (admin_id, created_at DESC);
