-- 0115: Deleting an account needs a recent sign-in, checked on the server.
--
-- Before: public.delete_my_account() only needed a signed-in session; the
-- app asked for the password first, but that check lived in the browser, and
-- members who only use Google (no password) couldn't delete at all.
--
-- Now: the session must have been started by a real sign-in within the last
-- 15 minutes. That's read from the token's own `amr` record, which Supabase
-- writes and signs.
--  * Only methods RevMate actually offers count: 'password' and 'oauth'
--    (Google). Everything else fails closed: token_refresh, anonymous,
--    recovery/invite/signup/email-change links, otp/magic links (not offered),
--    and any method name we don't know yet.
--  * A refresh never makes a session "fresh": refreshed tokens get a new
--    `iat`/`exp` (never used here) but keep each sign-in entry's original
--    timestamp, and a 'token_refresh' entry is ignored.
--  * delete_my_account(p_expected_user) also refuses unless the signed-in
--    token's own user is exactly the account the member asked to delete, so
--    confirming with a different Google account can never delete either.
-- The app either checks the password (a fresh sign-in) or asks Google-only
-- members to confirm with Google again. Older app versions keep working via
-- delete_my_account() (no argument), which has the same sign-in check.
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
    WHERE a->>'method' IN ('password', 'oauth')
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

CREATE OR REPLACE FUNCTION public.delete_my_account(p_expected_user uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE actor uuid := (SELECT auth.uid());
BEGIN
  IF actor IS NULL THEN RAISE EXCEPTION 'Sign in to delete your account'; END IF;
  IF p_expected_user IS NULL OR p_expected_user <> actor THEN
    RAISE EXCEPTION 'IDENTITY_MISMATCH: You''re signed in to a different account, so nothing was deleted.';
  END IF;
  IF NOT private.signed_in_recently(900) THEN
    RAISE EXCEPTION 'REAUTH_REQUIRED: For your safety, confirm it''s you again, then delete your account.';
  END IF;
  PERFORM private.delete_account(actor);
END; $$;
REVOKE ALL ON FUNCTION public.delete_my_account(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.delete_my_account(uuid) TO authenticated;
