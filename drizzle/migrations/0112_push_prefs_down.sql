-- Back to "every notification buzzes" without removing the trigger check.
BEGIN;
CREATE OR REPLACE FUNCTION private.push_allowed(p_user uuid, p_kind text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$ SELECT true $$;
DROP TABLE IF EXISTS public.push_prefs;
COMMIT;
