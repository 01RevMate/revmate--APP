-- Step 61: Advert to offer step counts (view, tap, asked to join, came back, sent). Anonymous counts only.
-- Copy of drizzle/migrations/0107_advert_steps.sql. Safe to re-run. Run after step 60.

-- Advert to offer: anonymous daily counts of each step on an advert, so
-- Admin → Analytics can show where people drop off:
--   view            opened someone else's advert
--   tap             tapped Swap with my car, Make an offer or Message
--   asked_to_join   was a guest, so was asked to sign up first
--   back_after_join signed up and came back to that advert
--   sent            sent the swap invitation, offer or first message
-- Counts only, per UK day, source (tiktok, facebook…), signed in or not, and
-- which action (swap, offer, message). No user ids, advert ids, IPs or
-- message text. Each step is counted once per advert per open tab.
-- admin_advert_steps(p_days) returns the counts plus the day counting began
-- for these steps and for page visits (0106), so the page can say when the
-- numbers are still too new to compare. Needs 0065 and 0106.
-- Additive and safe to re-run. Rollback: 0107_advert_steps_down.sql.

BEGIN;

CREATE TABLE IF NOT EXISTS public.advert_steps (
  day date NOT NULL,
  source text NOT NULL CHECK (source ~ '^[a-z0-9_.-]{1,40}$'),
  member boolean NOT NULL,
  step text NOT NULL CHECK (step IN ('view', 'tap', 'asked_to_join', 'back_after_join', 'sent')),
  action text NOT NULL CHECK (action IN ('none', 'swap', 'offer', 'message')),
  n int NOT NULL DEFAULT 0,
  PRIMARY KEY (day, source, member, step, action)
);
ALTER TABLE public.advert_steps ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.advert_steps FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.advert_steps TO service_role;

CREATE OR REPLACE FUNCTION public.record_advert_step(p_step text, p_action text, p_source text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  st text := lower(btrim(coalesce(p_step, '')));
  ac text := lower(btrim(coalesce(p_action, 'none')));
  s text := coalesce(private.campaign_label(p_source), 'direct');
BEGIN
  IF st NOT IN ('view', 'tap', 'asked_to_join', 'back_after_join', 'sent') THEN RETURN; END IF;
  IF ac NOT IN ('none', 'swap', 'offer', 'message') THEN ac := 'none'; END IF;
  INSERT INTO public.advert_steps (day, source, member, step, action, n)
  VALUES ((now() AT TIME ZONE 'Europe/London')::date, s, (SELECT auth.uid()) IS NOT NULL, st, ac, 1)
  ON CONFLICT (day, source, member, step, action)
  DO UPDATE SET n = public.advert_steps.n + 1;
END;
$$;
REVOKE ALL ON FUNCTION public.record_advert_step(text, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.record_advert_step(text, text, text) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.admin_advert_steps(p_days int DEFAULT 30)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  nd int := greatest(1, least(coalesce(p_days, 30), 365));
  d0 date := (now() AT TIME ZONE 'Europe/London')::date - nd + 1;
BEGIN
  IF NOT private.is_revmate_admin(auth.uid()) THEN
    RAISE EXCEPTION 'Admins only' USING ERRCODE = 'insufficient_privilege';
  END IF;
  RETURN jsonb_build_object(
    'steps_since', (SELECT min(day) FROM public.advert_steps),
    'visits_since', (SELECT min(day) FROM public.site_visits),
    'rows', coalesce((
      SELECT jsonb_agg(x) FROM (
        SELECT source, member, step, action, sum(n)::int AS n
        FROM public.advert_steps WHERE day >= d0
        GROUP BY source, member, step, action
      ) x), '[]'::jsonb)
  );
END;
$$;
REVOKE ALL ON FUNCTION public.admin_advert_steps(int) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_advert_steps(int) TO authenticated;

COMMIT;
