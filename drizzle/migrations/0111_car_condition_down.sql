BEGIN;
ALTER TABLE public.listings DROP COLUMN IF EXISTS car_condition;
COMMIT;
