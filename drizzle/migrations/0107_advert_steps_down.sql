-- Undo 0107_advert_steps.sql.
BEGIN;
DROP FUNCTION IF EXISTS public.admin_advert_steps(int);
DROP FUNCTION IF EXISTS public.record_advert_step(text, text, text);
DROP TABLE IF EXISTS public.advert_steps;
COMMIT;
