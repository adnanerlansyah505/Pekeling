-- ---------------------------------------------------------------------------
-- 0002 — Catalog: categories, vendor profiles, menu items
-- ---------------------------------------------------------------------------

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'vendor_profile_status') THEN
    CREATE TYPE vendor_profile_status AS ENUM ('pending', 'approved', 'suspended');
  END IF;
END
$$;

-- Two-level taxonomy: group rows (Makanan / Minuman) and leaf rows
-- (Siomay & batagor / Es teh & kopi). A vendor points at a leaf.
CREATE TABLE IF NOT EXISTS categories (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  parent_id  uuid REFERENCES categories (id) ON DELETE SET NULL,
  slug       text NOT NULL,
  name       text NOT NULL,
  icon       text,
  sort_order integer NOT NULL DEFAULT 0,
  is_active  boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS categories_slug_key ON categories (slug);
CREATE INDEX IF NOT EXISTS categories_parent_id_idx ON categories (parent_id);

CREATE TABLE IF NOT EXISTS vendor_profiles (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id        uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  slug           text NOT NULL,
  -- Generic name so a vendor account can be migrated to a regular user easily.
  name           text NOT NULL,
  category_id    uuid REFERENCES categories (id) ON DELETE SET NULL,
  photo_url      text,
  bio            text,
  about          text,
  operating_area text,
  fixed_spot     text,
  status         vendor_profile_status NOT NULL DEFAULT 'pending',
  approved_at    timestamptz,
  approved_by    uuid REFERENCES users (id) ON DELETE SET NULL,
  created_at     timestamptz NOT NULL DEFAULT now(),
  updated_at     timestamptz NOT NULL DEFAULT now(),
  deleted_at     timestamptz
);

CREATE UNIQUE INDEX IF NOT EXISTS vendor_profiles_user_id_key ON vendor_profiles (user_id);
CREATE UNIQUE INDEX IF NOT EXISTS vendor_profiles_slug_key ON vendor_profiles (slug);
CREATE INDEX IF NOT EXISTS vendor_profiles_status_category_idx
  ON vendor_profiles (status, category_id);

CREATE TABLE IF NOT EXISTS menu_items (
  id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  vendor_id          uuid NOT NULL REFERENCES vendor_profiles (id) ON DELETE CASCADE,
  name               text NOT NULL,
  description        text,
  -- Rupiah with sen. Formatting lives in the UI.
  price              numeric(12, 2) NOT NULL,
  is_available_today boolean NOT NULL DEFAULT true,
  sort_order         integer NOT NULL DEFAULT 0,
  created_at         timestamptz NOT NULL DEFAULT now(),
  updated_at         timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS menu_items_vendor_id_idx ON menu_items (vendor_id);
