-- Step 66: Phone buzz limits become opt-in (all off by default), with switches in Settings.
-- Copy of drizzle/migrations/0112_push_prefs.sql. Safe to re-run.

-- Phone push limits become opt-in (0112). Each member chooses in Settings:
--   quiet_hours   10pm–8am UK only urgent kinds (messages, offers, swaps...) buzz
--   limit_nudges  tips/reminders max 2 buzzes a day, paused after 3 unopened
--   limit_likes   likes max 3 buzzes an hour
-- No row (the default) = all off = every notification buzzes, as before 0110.
-- The bell is never affected. Replaces private.push_allowed from 0110; the
-- trigger is unchanged. Safe to re-run. Rollback: 0112_push_prefs_down.sql.

BEGIN;

CREATE TABLE IF NOT EXISTS public.push_prefs (
  user_id uuid PRIMARY KEY REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  quiet_hours boolean NOT NULL DEFAULT false,
  limit_nudges boolean NOT NULL DEFAULT false,
  limit_likes boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.push_prefs ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.push_prefs FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON public.push_prefs TO authenticated;
GRANT ALL ON public.push_prefs TO service_role;
DROP POLICY IF EXISTS push_prefs_own_read ON public.push_prefs;
CREATE POLICY push_prefs_own_read ON public.push_prefs FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));
DROP POLICY IF EXISTS push_prefs_own_insert ON public.push_prefs;
CREATE POLICY push_prefs_own_insert ON public.push_prefs FOR INSERT TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()));
DROP POLICY IF EXISTS push_prefs_own_update ON public.push_prefs;
CREATE POLICY push_prefs_own_update ON public.push_prefs FOR UPDATE TO authenticated
  USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));

CREATE OR REPLACE FUNCTION private.push_allowed(p_user uuid, p_kind text)
RETURNS boolean
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  pref record;
  hr int := extract(hour FROM now() AT TIME ZONE 'Europe/London');
  urgent constant text[] := ARRAY['message','offer','offer_update','swap','swap_update',
    'auction_bid','auction_outbid','auction_won','auction_ended','charge_request',
    'charge_update','order_update'];
  nudges constant text[] := ARRAY['app_update','weekly_recap','rank_up','car_of_week',
    'challenge','resolve_prompt','badge','review_request','mot_reminder','tax_reminder',
    'meet_reminder','search_alert','price_drop'];
  likes constant text[] := ARRAY['like','car_like','comment_like'];
BEGIN
  SELECT quiet_hours, limit_nudges, limit_likes INTO pref
  FROM public.push_prefs WHERE user_id = p_user;
  IF NOT FOUND THEN RETURN true; END IF;
  IF p_kind = ANY (urgent) THEN RETURN true; END IF;
  IF pref.quiet_hours AND (hr >= 22 OR hr < 8) THEN RETURN false; END IF;
  IF pref.limit_nudges AND p_kind = ANY (nudges) THEN
    IF (SELECT count(*) FROM private.push_dispatches d
        JOIN public.notifications n ON n.id = d.notification_id
        WHERE n.user_id = p_user AND n.kind = ANY (nudges)
          AND d.created_at > now() - interval '24 hours') >= 2 THEN
      RETURN false;
    END IF;
    IF (SELECT count(*) = 3 AND bool_and(x.read_at IS NULL) FROM (
          SELECT n.read_at FROM private.push_dispatches d
          JOIN public.notifications n ON n.id = d.notification_id
          WHERE n.user_id = p_user AND n.kind = ANY (nudges)
          ORDER BY d.created_at DESC LIMIT 3) x) THEN
      RETURN false;
    END IF;
  END IF;
  IF pref.limit_likes AND p_kind = ANY (likes) AND (
      SELECT count(*) FROM private.push_dispatches d
      JOIN public.notifications n ON n.id = d.notification_id
      WHERE n.user_id = p_user AND n.kind = ANY (likes)
        AND d.created_at > now() - interval '1 hour') >= 3 THEN
    RETURN false;
  END IF;
  RETURN true;
END;
$$;
REVOKE ALL ON FUNCTION private.push_allowed(uuid, text) FROM PUBLIC, anon, authenticated;

COMMIT;
