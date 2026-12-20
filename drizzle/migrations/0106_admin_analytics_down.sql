-- Undo 0106_admin_analytics.sql.
BEGIN;
DROP FUNCTION IF EXISTS public.admin_analytics(int);
DROP FUNCTION IF EXISTS public.record_page_view(uuid, text, text, boolean);
DROP TRIGGER IF EXISTS profiles_count_daily_active ON public.profiles;
DROP FUNCTION IF EXISTS private.count_daily_active();
DROP TABLE IF EXISTS public.daily_active_members;
DROP TABLE IF EXISTS public.page_view_counts;
DROP TABLE IF EXISTS public.site_visits;
COMMIT;
