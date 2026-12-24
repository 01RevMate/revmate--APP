-- Rollback for 0117. Removes the profile/comment/story reports and their
-- functions (any reports made are deleted with the table). Post, advert and
-- other reports, and blocking, are untouched. Re-runnable.
DROP FUNCTION IF EXISTS public.admin_review_content_report(uuid, text);
DROP FUNCTION IF EXISTS public.admin_content_reports(text);
DROP FUNCTION IF EXISTS public.report_content(text, uuid, text, text);
DROP TABLE IF EXISTS public.content_reports;
