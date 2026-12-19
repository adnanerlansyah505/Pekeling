-- ---------------------------------------------------------------------------
-- 0007 — Reviews, interactions and aggregates
-- ---------------------------------------------------------------------------

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'interaction_type') THEN
    CREATE TYPE interaction_type AS ENUM ('view', 'chat', 'directions');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'review_status') THEN
    CREATE TYPE review_status AS ENUM ('published', 'held', 'hidden', 'removed');
  END IF;
END
$$;

-- Fixed review tag vocabulary (PRD §6.3). Normalised so labels can change
-- without a type migration and tag counts stay queryable.
CREATE TABLE IF NOT EXISTS tags (
  id         smallserial PRIMARY KEY,
  slug       text NOT NULL,
  label      text NOT NULL,
  sort_order integer NOT NULL DEFAULT 0,
  is_active  boolean NOT NULL DEFAULT true
);

CREATE UNIQUE INDEX IF NOT EXISTS tags_slug_key ON tags (slug);

INSERT INTO tags (slug, label, sort_order) VALUES
  ('taste',        'Rasa',      1),
  ('portion',      'Porsi',     2),
  ('value',        'Harga',     3),
  ('friendliness', 'Keramahan', 4),
  ('cleanliness',  'Kebersihan',5)
ON CONFLICT (slug) DO NOTHING;

CREATE TABLE IF NOT EXISTS vendor_interactions (
  id              bigserial PRIMARY KEY,
  customer_id     uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  vendor_id       uuid NOT NULL REFERENCES vendor_profiles (id) ON DELETE CASCADE,
  session_id      uuid REFERENCES vendor_sessions (id) ON DELETE SET NULL,
  type            interaction_type NOT NULL,
  within_radius   boolean NOT NULL DEFAULT false,
  distance_bucket text,
  occurred_at     timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS vendor_interactions_customer_vendor_idx
  ON vendor_interactions (customer_id, vendor_id, occurred_at DESC);
CREATE INDEX IF NOT EXISTS vendor_interactions_vendor_idx
  ON vendor_interactions (vendor_id, occurred_at DESC);

CREATE TABLE IF NOT EXISTS reviews (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  vendor_id         uuid NOT NULL REFERENCES vendor_profiles (id) ON DELETE CASCADE,
  customer_id       uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  session_id        uuid REFERENCES vendor_sessions (id) ON DELETE SET NULL,
  rating            smallint NOT NULL CHECK (rating BETWEEN 1 AND 5),
  body              text CHECK (char_length(body) <= 500),
  status            review_status NOT NULL DEFAULT 'published',
  last_published_at timestamptz,
  created_at        timestamptz NOT NULL DEFAULT now(),
  updated_at        timestamptz NOT NULL DEFAULT now(),
  edited_at         timestamptz,
  deleted_at        timestamptz
);

CREATE UNIQUE INDEX IF NOT EXISTS reviews_vendor_customer_key
  ON reviews (vendor_id, customer_id);
CREATE INDEX IF NOT EXISTS reviews_vendor_status_created_idx
  ON reviews (vendor_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS reviews_customer_idx ON reviews (customer_id);

CREATE TABLE IF NOT EXISTS review_tags (
  review_id uuid NOT NULL REFERENCES reviews (id) ON DELETE CASCADE,
  tag_id    smallint NOT NULL REFERENCES tags (id) ON DELETE CASCADE,
  PRIMARY KEY (review_id, tag_id)
);

CREATE TABLE IF NOT EXISTS review_replies (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  review_id  uuid NOT NULL REFERENCES reviews (id) ON DELETE CASCADE,
  body       text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS review_replies_review_id_key
  ON review_replies (review_id);

-- Materialised cache (PRD §11.6): avoids AVG/COUNT on the map read path.
CREATE TABLE IF NOT EXISTS vendor_rating_aggregates (
  vendor_id      uuid PRIMARY KEY REFERENCES vendor_profiles (id) ON DELETE CASCADE,
  review_count   integer NOT NULL DEFAULT 0,
  rating_sum     integer NOT NULL DEFAULT 0,
  raw_mean       numeric(3, 2),
  bayesian_score numeric(4, 3),
  tag_counts     jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at     timestamptz NOT NULL DEFAULT now()
);
