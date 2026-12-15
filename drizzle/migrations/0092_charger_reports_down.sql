-- Rollback for 0092_charger_reports.sql: removes charger check-ins and their functions.
DROP FUNCTION IF EXISTS public.charger_reports_ready();
DROP FUNCTION IF EXISTS public.charger_status(text[]);
DROP TABLE IF EXISTS public.charger_reports;
DROP FUNCTION IF EXISTS private.stamp_charger_report();
