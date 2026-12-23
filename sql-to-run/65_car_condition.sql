-- Step 65: Spares or repairs / Non-runner badge on car adverts.
-- Copy of drizzle/migrations/0111_car_condition.sql. Safe to re-run.

-- How a car advert runs (0111): NULL = drives fine, or 'spares_repairs' /
-- 'non_runner'. Shown as a badge on the advert and its card. Written by the
-- owner through the normal advert insert/update (existing owner-only rules).
-- Additive and safe to re-run. Rollback: 0111_car_condition_down.sql.

BEGIN;

ALTER TABLE public.listings
  ADD COLUMN IF NOT EXISTS car_condition text
    CHECK (car_condition IS NULL OR car_condition IN ('spares_repairs', 'non_runner'));

COMMIT;
