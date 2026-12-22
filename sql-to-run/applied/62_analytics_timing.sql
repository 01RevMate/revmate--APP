-- Step 62: Analytics accuracy and timing (time to join, time on screen; removes Lovable test visits).
-- Copy of drizzle/migrations/0108_analytics_timing.sql. Safe to re-run. Run after step 60.

-- Analytics accuracy and timing (needs 0106; 0107 optional).
--   * Visits from you testing in the Lovable editor are removed and never
--     counted again (source lovable / lovableproject / gptengineer).
--   * Time on screen per page area: record_page_view adds the time between
--     one call and the next from the same tab (at most 75 seconds, so a tab
--     left in the background never counts) to page_time_counts.
--   * Time to join: mark_tab_joined(tab) notes when a tab's guest made an
--     account and how many pages they had seen. One per tab. Signed-in
--     calls only count for an account made in the last hour, timed from
--     the account's own creation time.
--   * admin_analytics_timing(p_days): the numbers for the Analytics page.
--     Admins only. Counts and times only: no names, no user ids.
-- Additive and safe to re-run.

BEGIN;

ALTER TABLE public.site_visits ADD COLUMN IF NOT EXISTS joined_at timestamptz;
ALTER TABLE public.site_visits ADD COLUMN IF NOT EXISTS join_pages int;
CREATE INDEX IF NOT EXISTS site_visits_joined_idx ON public.site_visits (joined_at)
  WHERE joined_at IS NOT NULL;

CREATE TABLE IF NOT EXISTS public.page_time_counts (
  day date NOT NULL,
  area text NOT NULL CHECK (area ~ '^[a-z_-]{1,24}$'),
  member boolean NOT NULL,
  secs bigint NOT NULL DEFAULT 0,
  PRIMARY KEY (day, area, member)
);
ALTER TABLE public.page_time_counts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.page_time_counts FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.page_time_counts TO service_role;

-- Testing from the Lovable editor isn't real visitors.
DELETE FROM public.site_visits WHERE source IN ('lovable', 'lovableproject', 'gptengineer');
DELETE FROM public.page_view_counts WHERE source IN ('lovable', 'lovableproject', 'gptengineer');
DELETE FROM public.campaign_visits WHERE source IN ('lovable', 'lovableproject', 'gptengineer');
DO $$
BEGIN
  IF to_regclass('public.advert_steps') IS NOT NULL THEN
    DELETE FROM public.advert_steps WHERE source IN ('lovable', 'lovableproject', 'gptengineer');
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.record_page_view(
  p_tab uuid, p_area text, p_source text, p_new_page boolean DEFAULT true
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  a text := CASE WHEN lower(btrim(p_area)) ~ '^[a-z_-]{1,24}$' THEN lower(btrim(p_area)) END;
  s text := coalesce(private.campaign_label(p_source), 'direct');
  is_member boolean := (SELECT auth.uid()) IS NOT NULL;
  uk timestamp := now() AT TIME ZONE 'Europe/London';
  v public.site_visits%ROWTYPE;
  gap numeric;
BEGIN
  IF p_tab IS NULL OR a IS NULL OR a = 'admin'
     OR s IN ('lovable', 'lovableproject', 'gptengineer') THEN
    RETURN;
  END IF;
  SELECT * INTO v FROM public.site_visits WHERE tab = p_tab;
  IF NOT FOUND THEN
    IF NOT p_new_page THEN RETURN; END IF;
    INSERT INTO public.site_visits (tab, day, source, landing, area, member)
    VALUES (p_tab, uk::date, s, a, a, is_member)
    ON CONFLICT (tab) DO NOTHING;
  ELSE
    -- One tab can't run up the numbers: 300 pages and 12 hours at most.
    IF v.pages >= 300 OR v.first_seen < now() - interval '12 hours' THEN RETURN; END IF;
    -- Time on screen goes to the page they were on. A gap over 75 seconds
    -- means the tab was in the background, so it isn't counted.
    gap := extract(epoch FROM now() - v.last_seen);
    IF gap > 0 AND gap <= 75 THEN
      INSERT INTO public.page_time_counts (day, area, member, secs)
      VALUES (uk::date, v.area, v.member OR is_member, round(gap)::bigint)
      ON CONFLICT (day, area, member)
      DO UPDATE SET secs = public.page_time_counts.secs + excluded.secs;
    END IF;
    UPDATE public.site_visits
    SET area = a,
        member = member OR is_member,
        pages = pages + CASE WHEN p_new_page THEN 1 ELSE 0 END,
        last_seen = now()
    WHERE tab = p_tab;
  END IF;
  IF p_new_page THEN
    INSERT INTO public.page_view_counts (day, hour, area, source, member, views)
    VALUES (uk::date, extract(hour FROM uk)::smallint, a, coalesce(v.source, s), is_member, 1)
    ON CONFLICT (day, hour, area, source, member)
    DO UPDATE SET views = public.page_view_counts.views + 1;
  END IF;
  IF random() < 0.01 THEN
    DELETE FROM public.site_visits WHERE day < uk::date - 90;
  END IF;
END;
$$;
REVOKE ALL ON FUNCTION public.record_page_view(uuid, text, text, boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.record_page_view(uuid, text, text, boolean) TO anon, authenticated;

-- Called once when a guest makes an account in this tab.
CREATE OR REPLACE FUNCTION public.mark_tab_joined(p_tab uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  uid uuid := (SELECT auth.uid());
  at timestamptz := now();
  made timestamptz;
BEGIN
  IF p_tab IS NULL THEN RETURN; END IF;
  IF uid IS NOT NULL THEN
    -- Signed in: only a brand-new account, timed from when it was made.
    SELECT p.created_at INTO made FROM public.profiles p WHERE p.user_id = uid;
    IF made IS NULL OR made < now() - interval '1 hour' THEN RETURN; END IF;
    at := made;
  END IF;
  UPDATE public.site_visits
  SET joined_at = greatest(at, first_seen),
      join_pages = pages
  WHERE tab = p_tab
    AND joined_at IS NULL
    AND first_seen <= at + interval '5 minutes'
    -- Signed out, the tab must still be a guest's.
    AND (uid IS NOT NULL OR NOT member);
END;
$$;
REVOKE ALL ON FUNCTION public.mark_tab_joined(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.mark_tab_joined(uuid) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.admin_analytics_timing(p_days int DEFAULT 30)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  n int := greatest(1, least(coalesce(p_days, 30), 365));
  d0 date := private.uk_today() - n + 1;
  out jsonb;
BEGIN
  IF NOT private.is_revmate_admin(auth.uid()) THEN
    RAISE EXCEPTION 'Admins only' USING ERRCODE = 'insufficient_privilege';
  END IF;
  WITH j AS (
    SELECT source, landing, coalesce(join_pages, 1) AS pages,
           greatest(0, extract(epoch FROM joined_at - first_seen))::numeric AS secs
    FROM public.site_visits
    WHERE joined_at IS NOT NULL
      AND (joined_at AT TIME ZONE 'Europe/London')::date >= d0
  ), v AS (
    SELECT greatest(0, extract(epoch FROM last_seen - first_seen))::numeric AS secs, pages
    FROM public.site_visits WHERE day >= d0
  )
  SELECT jsonb_build_object(
    'days', n,
    'joins', (SELECT count(*) FROM j),
    'median_secs', (SELECT round(percentile_cont(0.5) WITHIN GROUP (ORDER BY secs)) FROM j),
    'median_pages', (SELECT round(percentile_cont(0.5) WITHIN GROUP (ORDER BY pages)) FROM j),
    'buckets', (SELECT jsonb_build_object(
        'under_1m', count(*) FILTER (WHERE secs < 60),
        'm1_5', count(*) FILTER (WHERE secs >= 60 AND secs < 300),
        'm5_15', count(*) FILTER (WHERE secs >= 300 AND secs < 900),
        'm15_60', count(*) FILTER (WHERE secs >= 900 AND secs < 3600),
        'over_1h', count(*) FILTER (WHERE secs >= 3600)) FROM j),
    'by_source', (SELECT coalesce(jsonb_agg(x ORDER BY x.joins DESC, x.source), '[]'::jsonb) FROM (
        SELECT source, count(*) AS joins,
               round(percentile_cont(0.5) WITHIN GROUP (ORDER BY secs)) AS median_secs
        FROM j GROUP BY source) x),
    'by_landing', (SELECT coalesce(jsonb_agg(x ORDER BY x.joins DESC, x.landing), '[]'::jsonb) FROM (
        SELECT landing, count(*) AS joins FROM j GROUP BY landing) x),
    'visits', (SELECT count(*) FROM v),
    'visit_median_secs', (SELECT round(percentile_cont(0.5) WITHIN GROUP (ORDER BY secs)) FROM v),
    'visit_median_pages', (SELECT round(percentile_cont(0.5) WITHIN GROUP (ORDER BY pages)) FROM v),
    'areas', (SELECT coalesce(jsonb_agg(x ORDER BY x.secs DESC, x.area), '[]'::jsonb) FROM (
        SELECT t.area, sum(t.secs)::bigint AS secs,
               coalesce((SELECT sum(p.views) FROM public.page_view_counts p
                         WHERE p.area = t.area AND p.day >= d0), 0)::bigint AS views
        FROM public.page_time_counts t WHERE t.day >= d0 GROUP BY t.area) x),
    'time_since', (SELECT min(day) FROM public.page_time_counts),
    'joins_since', (SELECT min(joined_at AT TIME ZONE 'Europe/London')::date FROM public.site_visits
                    WHERE joined_at IS NOT NULL)
  ) INTO out;
  RETURN out;
END;
$$;
REVOKE ALL ON FUNCTION public.admin_analytics_timing(int) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_analytics_timing(int) TO authenticated;

COMMIT;
