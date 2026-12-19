-- ---------------------------------------------------------------------------
-- 0004 — Engagement: follows, notification preferences, inbox, push
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS follows (
  customer_id uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  vendor_id   uuid NOT NULL REFERENCES vendor_profiles (id) ON DELETE CASCADE,
  created_at  timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (customer_id, vendor_id)
);

CREATE INDEX IF NOT EXISTS follows_vendor_id_idx ON follows (vendor_id);

CREATE TABLE IF NOT EXISTS notification_prefs (
  user_id     uuid PRIMARY KEY REFERENCES users (id) ON DELETE CASCADE,
  radius_m    integer NOT NULL DEFAULT 500,
  quiet_start time NOT NULL DEFAULT '21:00:00',
  quiet_end   time NOT NULL DEFAULT '06:00:00',
  digest_mode boolean NOT NULL DEFAULT false,
  -- Per-type booleans, e.g. {"vendor_live": true, "chat": true}
  toggles     jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS notifications (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  type       text NOT NULL,
  vendor_id  uuid REFERENCES vendor_profiles (id) ON DELETE SET NULL,
  payload    jsonb NOT NULL DEFAULT '{}'::jsonb,
  sent_at    timestamptz,
  read_at    timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS notifications_user_created_idx
  ON notifications (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS notifications_unread_idx
  ON notifications (user_id) WHERE read_at IS NULL;

CREATE TABLE IF NOT EXISTS push_subscriptions (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  endpoint     text NOT NULL,
  p256dh       text NOT NULL,
  auth         text NOT NULL,
  user_agent   text,
  created_at   timestamptz NOT NULL DEFAULT now(),
  last_used_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS push_subscriptions_endpoint_key
  ON push_subscriptions (endpoint);
CREATE INDEX IF NOT EXISTS push_subscriptions_user_id_idx
  ON push_subscriptions (user_id);
