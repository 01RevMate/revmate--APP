-- Rollback for 0103_advert_end_reasons.sql. Adverts themselves are untouched;
-- only the saved reasons and their functions go.
DROP FUNCTION IF EXISTS public.admin_listing_end_reasons(int);
DROP FUNCTION IF EXISTS public.send_my_relist_reminders();
DROP FUNCTION IF EXISTS public.record_listing_end(uuid, text, text);
DROP TABLE IF EXISTS public.listing_end_reasons;
