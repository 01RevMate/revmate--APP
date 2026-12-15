-- Step 45: charger check-ins (drivers report how a public charger went; anonymous to everyone else).
-- Copy of drizzle/migrations/0092_charger_reports.sql. Safe to re-run.
-- Rollback: drizzle/migrations/0092_charger_reports_down.sql

-- Charger check-ins: RevMate drivers say how a public charger went (worked, slow, card reader or
-- payment problem, wouldn't start, out of order, blocked, queue), so the next driver knows before
-- they get there. Additive and reversible (0092_charger_reports_down.sql).
--
-- Privacy (docs/LOCATION_PRIVACY.md): a report says a member was at a charger, so nobody else ever
-- sees who reported. Members only read their own rows; everyone else gets counts and the latest
-- outcome per charger from charger_status(), with times rounded to 5 minutes. Reports older than
-- 7 days are ignored, and members can delete theirs. Rows go with the account.
--
-- Charger ids are the map's own: OpenStreetMap ("node/123", "way/45", "relation/6") or
-- Open Charge Map ("ocm/789").

CREATE TABLE IF NOT EXISTS public.charger_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  charger_id text NOT NULL CHECK (charger_id ~ '^(node|way|relation|ocm)/[0-9]{1,15}$'),
  user_id uuid NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  outcome text NOT NULL CHECK (outcome IN ('worked', 'slow', 'payment', 'wont_start', 'broken', 'blocked', 'queue')),
  connector text CHECK (connector IS NULL OR connector IN ('ccs', 'chademo', 'type2', 'tesla', 'type1', 'plug')),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS charger_reports_charger_idx ON public.charger_reports (charger_id, created_at DESC);
CREATE INDEX IF NOT EXISTS charger_reports_user_idx ON public.charger_reports (user_id, created_at DESC);

-- Who and when are set by the database; a member can report the same charger once every
-- 10 minutes and up to 30 times a day.
CREATE OR REPLACE FUNCTION private.stamp_charger_report() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  me uuid := (SELECT auth.uid());
BEGIN
  IF me IS NULL THEN RETURN NEW; END IF; -- server-side jobs
  NEW.user_id := me;
  NEW.created_at := now();
  IF EXISTS (SELECT 1 FROM public.charger_reports r
             WHERE r.user_id = me AND r.charger_id = NEW.charger_id AND r.created_at > now() - interval '10 minutes') THEN
    RAISE EXCEPTION 'You reported this charger a moment ago. Thanks!';
  END IF;
  IF (SELECT count(*) FROM public.charger_reports r WHERE r.user_id = me AND r.created_at > now() - interval '1 day') >= 30 THEN
    RAISE EXCEPTION 'That''s a lot of reports today. Try again tomorrow.';
  END IF;
  RETURN NEW;
END; $$;
DROP TRIGGER IF EXISTS stamp_charger_report ON public.charger_reports;
CREATE TRIGGER stamp_charger_report BEFORE INSERT ON public.charger_reports
  FOR EACH ROW EXECUTE FUNCTION private.stamp_charger_report();
REVOKE ALL ON FUNCTION private.stamp_charger_report() FROM PUBLIC, anon, authenticated;

ALTER TABLE public.charger_reports ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.charger_reports FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, DELETE ON public.charger_reports TO authenticated;
GRANT ALL ON public.charger_reports TO service_role;

DROP POLICY IF EXISTS charger_reports_read_own ON public.charger_reports;
CREATE POLICY charger_reports_read_own ON public.charger_reports FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()) OR private.is_revmate_admin((SELECT auth.uid())));
DROP POLICY IF EXISTS charger_reports_insert ON public.charger_reports;
CREATE POLICY charger_reports_insert ON public.charger_reports FOR INSERT TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()) AND private.is_active_account((SELECT auth.uid())));
DROP POLICY IF EXISTS charger_reports_delete ON public.charger_reports;
CREATE POLICY charger_reports_delete ON public.charger_reports FOR DELETE TO authenticated
  USING (user_id = (SELECT auth.uid()) OR private.is_revmate_admin((SELECT auth.uid())));

-- What drivers said about these chargers in the last 7 days. No member is ever identified.
CREATE OR REPLACE FUNCTION public.charger_status(p_ids text[])
RETURNS TABLE (
  charger_id text,
  latest_outcome text,
  latest_at timestamptz,
  last_worked_at timestamptz,
  reports_7d integer,
  problems_24h integer,
  worked_24h integer,
  top_problem text
)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  WITH ids AS (
    SELECT DISTINCT i FROM unnest(coalesce(p_ids, '{}'::text[])) i LIMIT 300
  ), recent AS (
    SELECT r.charger_id, r.outcome, r.created_at
    FROM public.charger_reports r JOIN ids ON ids.i = r.charger_id
    WHERE r.created_at > now() - interval '7 days'
  )
  SELECT
    c.charger_id,
    (SELECT r.outcome FROM recent r WHERE r.charger_id = c.charger_id ORDER BY r.created_at DESC LIMIT 1),
    date_bin('5 minutes', max(c.created_at), timestamptz '2000-01-01'),
    date_bin('5 minutes', max(c.created_at) FILTER (WHERE c.outcome = 'worked'), timestamptz '2000-01-01'),
    count(*)::int,
    count(*) FILTER (WHERE c.outcome <> 'worked' AND c.created_at > now() - interval '24 hours')::int,
    count(*) FILTER (WHERE c.outcome = 'worked' AND c.created_at > now() - interval '24 hours')::int,
    (SELECT r.outcome FROM recent r
      WHERE r.charger_id = c.charger_id AND r.outcome <> 'worked' AND r.created_at > now() - interval '48 hours'
      GROUP BY r.outcome ORDER BY count(*) DESC, max(r.created_at) DESC LIMIT 1)
  FROM recent c
  GROUP BY c.charger_id
$$;
REVOKE ALL ON FUNCTION public.charger_status(text[]) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.charger_status(text[]) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.charger_reports_ready() RETURNS boolean
LANGUAGE sql STABLE SET search_path = '' AS $$ SELECT true $$;
GRANT EXECUTE ON FUNCTION public.charger_reports_ready() TO anon, authenticated;
