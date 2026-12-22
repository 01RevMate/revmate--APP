BEGIN;
DROP FUNCTION IF EXISTS public.admin_analytics_timing(int);
DROP FUNCTION IF EXISTS public.mark_tab_joined(uuid);
DROP TABLE IF EXISTS public.page_time_counts;
ALTER TABLE public.site_visits DROP COLUMN IF EXISTS join_pages;
ALTER TABLE public.site_visits DROP COLUMN IF EXISTS joined_at;
-- record_page_view: re-run 0106_admin_analytics.sql to restore the original.
COMMIT;
