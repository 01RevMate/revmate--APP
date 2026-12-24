-- Rollback for 0115: puts public.delete_my_account() back exactly as 0040
-- defined it, then removes the one-argument version and the helper. Safe to run more than once.

CREATE OR REPLACE FUNCTION public.delete_my_account() RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE actor uuid := (SELECT auth.uid());
BEGIN
  IF actor IS NULL THEN RAISE EXCEPTION 'Sign in to delete your account'; END IF;
  PERFORM private.delete_account(actor);
END; $$;
REVOKE ALL ON FUNCTION public.delete_my_account() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.delete_my_account() TO authenticated;

DROP FUNCTION IF EXISTS public.delete_my_account(uuid);
DROP FUNCTION IF EXISTS private.signed_in_recently(integer);
