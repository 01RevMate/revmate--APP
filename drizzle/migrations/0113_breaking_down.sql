-- Rollback for 0113_breaking.sql. Removes the parts lists (their data is lost).
BEGIN;
DROP TRIGGER IF EXISTS listings_business_guard ON public.listings;
DROP FUNCTION IF EXISTS private.guard_listing_business();
DROP TABLE IF EXISTS public.breaker_parts;
DROP FUNCTION IF EXISTS private.guard_breaker_part();
ALTER TABLE public.listings DROP COLUMN IF EXISTS breaking;
COMMIT;
