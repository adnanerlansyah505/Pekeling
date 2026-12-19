-- ---------------------------------------------------------------------------
-- 0009 — Daily menu availability reset marker
--
-- `is_available_today` is the vendor's chosen state. `availability_date`
-- records which local day (Asia/Jakarta) that choice belongs to. When the date
-- is absent or older than today, the menu is treated as available again.
-- ---------------------------------------------------------------------------

ALTER TABLE menu_items
  ADD COLUMN IF NOT EXISTS availability_date date;
