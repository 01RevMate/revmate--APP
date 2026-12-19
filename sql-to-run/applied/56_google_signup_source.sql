-- Step 56: Google sign-ups show which campaign they came from.
-- Copy of drizzle/migrations/0102_google_signup_source.sql. Safe to re-run.

-- Google sign-ups and campaigns: people who join with "Continue with Google"
-- don't fill in the sign-up form, so the campaign they came from was never
-- saved. Their app now saves it once, straight after joining.
--
-- Only works for a brand-new account (first 2 days), only once (the first
-- saved source is kept), and only stores short campaign words such as
-- "sell" and "facebook". Safe to re-run.

BEGIN;

CREATE OR REPLACE FUNCTION public.save_my_signup_source(
  p_campaign text,
  p_source text,
  p_medium text DEFAULT NULL,
  p_landing text DEFAULT NULL
)
RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  me uuid := (SELECT auth.uid());
  c text := private.campaign_label(p_campaign);
  s text := private.campaign_label(p_source);
BEGIN
  IF me IS NULL OR (c IS NULL AND s IS NULL) THEN RETURN false; END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.profiles WHERE user_id = me AND created_at > now() - interval '2 days'
  ) THEN
    RETURN false;
  END IF;
  INSERT INTO public.signup_sources (user_id, campaign, source, medium, landing)
  VALUES (
    me, c, s, private.campaign_label(p_medium),
    CASE WHEN p_landing ~ '^/[A-Za-z0-9/_.-]{0,99}$' THEN p_landing END
  )
  ON CONFLICT (user_id) DO NOTHING;
  RETURN FOUND;
END;
$$;

REVOKE ALL ON FUNCTION public.save_my_signup_source(text, text, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.save_my_signup_source(text, text, text, text) TO authenticated;

COMMIT;
