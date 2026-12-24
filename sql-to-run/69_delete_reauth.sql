-- 0115: Deleting an account needs a recent sign-in, checked on the server.
--
-- Before: public.delete_my_account() only needed a signed-in session; the
-- app asked for the password first, but that check lived in the browser, and
-- members who only use Google (no password) couldn't delete at all.
--
-- Now: the session must have been started by a real sign-in (password,
-- Google, email link…) within the last 15 minutes. That's read from the
-- token's own `amr` record, which Supabase writes and signs; refreshed
-- tokens keep the original sign-in time, so an old session on a borrowed
-- phone can't delete the account. The app either checks the password (a
-- fresh sign-in) or asks Google-only members to confirm with Google again.
-- Older app versions keep working: they check the password first.
--
-- Additive and re-runnable. Rollback: 0115_delete_reauth_down.sql

CREATE OR REPLACE FUNCTION private.signed_in_recently(max_age_seconds integer)
RETURNS boolean
LANGUAGE sql
STABLE
SET search_path = ''
AS $fn$
  SELECT coalesce((
    SELECT max((a->>'timestamp')::numeric)
    FROM jsonb_array_elements(
      CASE WHEN jsonb_typeof(auth.jwt()->'amr') = 'array' THEN auth.jwt()->'amr' ELSE '[]'::jsonb END
    ) AS a
    WHERE coalesce(a->>'method', '') NOT IN ('', 'token_refresh', 'anonymous')
      AND coalesce(a->>'timestamp', '') ~ '^[0-9]+(\.[0-9]+)?$'
  ) BETWEEN extract(epoch FROM now()) - max_age_seconds AND extract(epoch FROM now()) + 60, false);
$fn$;
REVOKE ALL ON FUNCTION private.signed_in_recently(integer) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.delete_my_account() RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE actor uuid := (SELECT auth.uid());
BEGIN
  IF actor IS NULL THEN RAISE EXCEPTION 'Sign in to delete your account'; END IF;
  IF NOT private.signed_in_recently(900) THEN
    RAISE EXCEPTION 'REAUTH_REQUIRED: For your safety, confirm it''s you again, then delete your account.';
  END IF;
  PERFORM private.delete_account(actor);
END; $$;
REVOKE ALL ON FUNCTION public.delete_my_account() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.delete_my_account() TO authenticated;
