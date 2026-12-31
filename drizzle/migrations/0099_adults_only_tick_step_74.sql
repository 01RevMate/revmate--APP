-- 74. RevMate is for people aged 18 and over, confirmed by a tick when they
-- agree to the Terms. A date of birth is no longer asked for. Safe to re-run.
-- Existing saved dates of birth are left as they are.

-- Agreeing to the Terms (which now includes "I'm 18 or over") without a date
-- of birth. The older record_consents() stays for app versions still open.
CREATE OR REPLACE FUNCTION public.accept_terms(
  p_terms text, p_privacy text, p_marketing boolean DEFAULT false
) RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''
AS $$
DECLARE
  actor uuid := (SELECT auth.uid());
BEGIN
  IF actor IS NULL OR NOT EXISTS (SELECT 1 FROM public.profiles WHERE user_id = actor) THEN
    RAISE EXCEPTION 'Sign in first';
  END IF;
  IF nullif(btrim(p_terms), '') IS NULL OR nullif(btrim(p_privacy), '') IS NULL THEN
    RAISE EXCEPTION 'Agree to the Terms and Privacy Policy to continue';
  END IF;
  INSERT INTO public.account_consents AS c (
    user_id, terms_version, terms_accepted_at, privacy_version,
    marketing_opt_in, marketing_updated_at
  ) VALUES (actor, btrim(p_terms), now(), btrim(p_privacy), coalesce(p_marketing, false), now())
  ON CONFLICT (user_id) DO UPDATE SET
    terms_version = EXCLUDED.terms_version,
    terms_accepted_at = now(),
    privacy_version = EXCLUDED.privacy_version,
    marketing_opt_in = EXCLUDED.marketing_opt_in,
    marketing_updated_at = CASE WHEN c.marketing_opt_in IS DISTINCT FROM EXCLUDED.marketing_opt_in
      THEN now() ELSE c.marketing_updated_at END,
    updated_at = now();
  RETURN 'ok';
END; $$;

REVOKE ALL ON FUNCTION public.accept_terms(text, text, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.accept_terms(text, text, boolean) TO authenticated;

-- Email sign-ups: save the agreement even when no date of birth is sent.
CREATE OR REPLACE FUNCTION private.record_signup_consents()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''
AS $$
DECLARE
  meta jsonb := coalesce(NEW.raw_user_meta_data, '{}'::jsonb);
  born date := NULL;
BEGIN
  IF nullif(meta ->> 'birth_date', '') IS NOT NULL THEN
    BEGIN
      born := (meta ->> 'birth_date')::date;
    EXCEPTION WHEN others THEN
      RAISE EXCEPTION 'Enter a valid date of birth';
    END;
    IF born < DATE '1900-01-01' OR born > private.london_today() THEN
      RAISE EXCEPTION 'Enter a valid date of birth';
    END IF;
    IF extract(year FROM age(private.london_today(), born)) < 13 THEN
      RAISE EXCEPTION 'You must be 13 or older to join RevMate';
    END IF;
  ELSIF nullif(meta ->> 'terms_version', '') IS NULL THEN
    RETURN NEW;
  END IF;
  INSERT INTO public.account_consents (
    user_id, birth_date, terms_version, terms_accepted_at, privacy_version,
    marketing_opt_in, marketing_updated_at
  ) VALUES (
    NEW.id, born,
    nullif(meta ->> 'terms_version', ''),
    CASE WHEN nullif(meta ->> 'terms_version', '') IS NOT NULL THEN now() END,
    nullif(meta ->> 'privacy_version', ''),
    coalesce((meta ->> 'marketing_opt_in')::boolean, false),
    now()
  ) ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
END; $$;

-- Visitors who aren't signed in see a member's public content once that
-- member has confirmed they're 18 or over by agreeing to the Terms. A saved
-- date of birth showing under 18 still keeps them private.
CREATE OR REPLACE FUNCTION private.is_known_adult(uid uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO ''
AS $$
  SELECT coalesce(
    private.account_age(uid) >= 18,
    EXISTS (
      SELECT 1 FROM public.account_consents c
      WHERE c.user_id = uid AND c.terms_accepted_at IS NOT NULL
    )
  )
$$;

CREATE OR REPLACE FUNCTION public.public_profile(target_username text)
RETURNS TABLE(user_id uuid, username text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO ''
AS $$
  SELECT p.user_id, p.username
  FROM public.profiles p
  WHERE lower(ltrim(p.username, '@')) = lower(ltrim(btrim(target_username), '@'))
    AND p.account_status = 'active'
    AND private.is_known_adult(p.user_id)
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.public_profile_handles(max_rows integer DEFAULT 5000)
RETURNS TABLE(username text, created_at timestamp with time zone)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO ''
AS $$
  SELECT p.username, p.created_at
  FROM public.profiles p
  WHERE p.account_status = 'active'
    AND private.is_known_adult(p.user_id)
  ORDER BY p.created_at DESC
  LIMIT least(greatest(max_rows, 1), 10000);
$$;
