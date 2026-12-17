-- 0098 Safe usernames for new accounts (needed before Google sign-in).
--
-- Before: an account created without a chosen username (e.g. "Continue with
-- Google") got the start of its email address as its public username, and if
-- that name was taken the whole sign-up failed.
--
-- Now:
--   * a username chosen at sign-up is used exactly as before;
--   * with no username (or one that's already taken) the account gets a
--     random one like @driver48213 that the member can change in Settings;
--   * the email address is never used for a username.
--
-- Only replaces the sign-up trigger function; no data is changed. Safe to re-run.

BEGIN;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  chosen text := NULLIF(regexp_replace(trim(COALESCE(NEW.raw_user_meta_data->>'username', '')), '^@+', ''), '');
  handle text;
  tries int := 0;
BEGIN
  IF chosen IS NOT NULL THEN
    handle := '@' || chosen;
  END IF;

  WHILE handle IS NULL OR EXISTS (SELECT 1 FROM public.profiles p WHERE p.username = handle) LOOP
    tries := tries + 1;
    IF tries > 20 THEN
      handle := '@driver' || replace(gen_random_uuid()::text, '-', '');
      EXIT;
    END IF;
    handle := '@driver' || (10000 + floor(random() * 90000))::int::text;
  END LOOP;

  INSERT INTO public.profiles (user_id, username)
  VALUES (NEW.id, handle)
  ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
END;
$function$;

COMMIT;
