-- Step 60: Admin → Analytics (live visitors, sources, trends, engagement). Anonymous counts only.
-- Copy of drizzle/migrations/0106_admin_analytics.sql. Safe to re-run.

-- Admin → Analytics: one place to see what's working.
--   * site_visits: one row per open browser tab (a random id made fresh on
--     every page load, kept only in memory; never stored on the device).
--     Holds the source (tiktok, facebook…), the first page area, how many
--     pages were seen and first/last seen times. No user id, IP or device
--     data. Rows older than 90 days are deleted.
--   * page_view_counts: page views per UK day, hour, page area and source.
--   * daily_active_members: how many members opened the app each UK day
--     (a count only, from record_daily_activity).
--   * admin_analytics(p_days): everything for the Analytics page as one
--     JSON object. Admins only. Counts only: no names, no message text.
-- Needs 0033 (private.uk_today, last_active_on) and 0065 (signup_sources,
-- campaign_visits, private.campaign_label). Additive and safe to re-run.

BEGIN;

CREATE TABLE IF NOT EXISTS public.site_visits (
  tab uuid PRIMARY KEY,
  day date NOT NULL DEFAULT private.uk_today(),
  source text NOT NULL CHECK (source ~ '^[a-z0-9_.-]{1,40}$'),
  landing text NOT NULL CHECK (landing ~ '^[a-z_-]{1,24}$'),
  area text NOT NULL CHECK (area ~ '^[a-z_-]{1,24}$'),
  member boolean NOT NULL DEFAULT false,
  pages int NOT NULL DEFAULT 1,
  first_seen timestamptz NOT NULL DEFAULT now(),
  last_seen timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS site_visits_day_idx ON public.site_visits (day);
CREATE INDEX IF NOT EXISTS site_visits_last_seen_idx ON public.site_visits (last_seen DESC);
ALTER TABLE public.site_visits ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.site_visits FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.site_visits TO service_role;

CREATE TABLE IF NOT EXISTS public.page_view_counts (
  day date NOT NULL,
  hour smallint NOT NULL CHECK (hour BETWEEN 0 AND 23),
  area text NOT NULL CHECK (area ~ '^[a-z_-]{1,24}$'),
  source text NOT NULL CHECK (source ~ '^[a-z0-9_.-]{1,40}$'),
  member boolean NOT NULL,
  views int NOT NULL DEFAULT 0,
  PRIMARY KEY (day, hour, area, source, member)
);
ALTER TABLE public.page_view_counts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.page_view_counts FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.page_view_counts TO service_role;

CREATE TABLE IF NOT EXISTS public.daily_active_members (
  day date PRIMARY KEY,
  members int NOT NULL DEFAULT 0
);
ALTER TABLE public.daily_active_members ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.daily_active_members FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.daily_active_members TO service_role;

-- Counts a member once per UK day when their last_active_on moves on.
CREATE OR REPLACE FUNCTION private.count_daily_active()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NEW.last_active_on IS NOT NULL
     AND (OLD.last_active_on IS NULL OR NEW.last_active_on > OLD.last_active_on) THEN
    INSERT INTO public.daily_active_members (day, members) VALUES (NEW.last_active_on, 1)
    ON CONFLICT (day) DO UPDATE SET members = public.daily_active_members.members + 1;
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION private.count_daily_active() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS profiles_count_daily_active ON public.profiles;
CREATE TRIGGER profiles_count_daily_active AFTER UPDATE OF last_active_on ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION private.count_daily_active();

-- Today so far, for members already seen today before this was installed.
INSERT INTO public.daily_active_members (day, members)
SELECT private.uk_today(), count(*)::int FROM public.profiles
WHERE last_active_on = private.uk_today()
ON CONFLICT (day) DO NOTHING;

-- Called by the app on each page (p_new_page) and once a minute while the
-- tab is open (heartbeat), so "live now" and time spent can be counted.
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
BEGIN
  IF p_tab IS NULL OR a IS NULL OR a = 'admin' THEN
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

-- Everything the Analytics page shows, for the last p_days UK days compared
-- with the p_days before that.
CREATE OR REPLACE FUNCTION public.admin_analytics(p_days int DEFAULT 30)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  n int := greatest(1, least(coalesce(p_days, 30), 365));
  today date := private.uk_today();
  d0 date := today - n + 1;          -- first day of this period
  p0 date := today - 2 * n + 1;      -- first day of the period before
  t0 timestamptz := (d0::timestamp AT TIME ZONE 'Europe/London');
  tp timestamptz := (p0::timestamp AT TIME ZONE 'Europe/London');
  out jsonb;
BEGIN
  IF NOT private.is_revmate_admin(auth.uid()) THEN
    RAISE EXCEPTION 'Admins only' USING ERRCODE = 'insufficient_privilege';
  END IF;

  WITH
  sv AS (SELECT * FROM public.site_visits WHERE day >= p0),
  pr AS (SELECT * FROM public.profiles WHERE created_at >= tp),
  cohort AS (
    SELECT p.user_id, p.last_active_on,
      coalesce(ss.source, CASE WHEN inv.invitee_id IS NOT NULL THEN 'invite' END, 'direct') AS source
    FROM public.profiles p
    LEFT JOIN public.signup_sources ss ON ss.user_id = p.user_id
    LEFT JOIN public.invites inv ON inv.invitee_id = p.user_id
    WHERE p.created_at >= t0
  ),
  act AS (
    SELECT c.user_id, c.source, c.last_active_on,
      EXISTS (SELECT 1 FROM public.garage_cars g WHERE g.user_id = c.user_id) AS has_car,
      EXISTS (SELECT 1 FROM public.listings l WHERE l.user_id = c.user_id) AS has_advert,
      EXISTS (SELECT 1 FROM public.posts po WHERE po.user_id = c.user_id) AS has_post,
      EXISTS (SELECT 1 FROM public.messages m WHERE m.sender_id = c.user_id) AS has_message
    FROM cohort c
  ),
  days AS (SELECT generate_series(d0, today, interval '1 day')::date AS day)
  SELECT jsonb_build_object(
    'days', n,
    'today', today,
    'live', (
      SELECT jsonb_build_object(
        'total', count(*),
        'members', count(*) FILTER (WHERE member),
        'areas', coalesce((SELECT jsonb_agg(x ORDER BY x.n DESC) FROM (
            SELECT area, count(*) AS n FROM public.site_visits
            WHERE last_seen > now() - interval '5 minutes' GROUP BY 1) x), '[]'::jsonb),
        'sources', coalesce((SELECT jsonb_agg(x ORDER BY x.n DESC) FROM (
            SELECT source, count(*) AS n FROM public.site_visits
            WHERE last_seen > now() - interval '5 minutes' GROUP BY 1) x), '[]'::jsonb)
      ) FROM public.site_visits WHERE last_seen > now() - interval '5 minutes'
    ),
    'totals', jsonb_build_object(
      'members', (SELECT count(*) FROM public.profiles),
      'active_today', (SELECT count(*) FROM public.profiles WHERE last_active_on >= today),
      'active_7d', (SELECT count(*) FROM public.profiles WHERE last_active_on > today - 7),
      'active_30d', (SELECT count(*) FROM public.profiles WHERE last_active_on > today - 30),
      'never_back', (SELECT count(*) FROM public.profiles
                     WHERE created_at < now() - interval '7 days'
                       AND (last_active_on IS NULL OR last_active_on <= (created_at AT TIME ZONE 'Europe/London')::date + 1))
    ),
    'kpis', jsonb_build_object(
      'visitors', jsonb_build_array(
        (SELECT count(*) FROM sv WHERE day >= d0), (SELECT count(*) FROM sv WHERE day < d0)),
      'guest_visitors', jsonb_build_array(
        (SELECT count(*) FROM sv WHERE day >= d0 AND NOT member), (SELECT count(*) FROM sv WHERE day < d0 AND NOT member)),
      'page_views', jsonb_build_array(
        (SELECT coalesce(sum(views), 0) FROM public.page_view_counts WHERE day >= d0),
        (SELECT coalesce(sum(views), 0) FROM public.page_view_counts WHERE day >= p0 AND day < d0)),
      'signups', jsonb_build_array(
        (SELECT count(*) FROM pr WHERE created_at >= t0), (SELECT count(*) FROM pr WHERE created_at < t0)),
      'active_members', jsonb_build_array(
        (SELECT coalesce(sum(members), 0) FROM public.daily_active_members WHERE day >= d0),
        (SELECT coalesce(sum(members), 0) FROM public.daily_active_members WHERE day >= p0 AND day < d0)),
      'posts', jsonb_build_array(
        (SELECT count(*) FROM public.posts WHERE created_at >= t0),
        (SELECT count(*) FROM public.posts WHERE created_at >= tp AND created_at < t0)),
      'comments', jsonb_build_array(
        (SELECT count(*) FROM public.post_comments WHERE created_at >= t0),
        (SELECT count(*) FROM public.post_comments WHERE created_at >= tp AND created_at < t0)),
      'likes', jsonb_build_array(
        (SELECT count(*) FROM public.post_likes WHERE created_at >= t0),
        (SELECT count(*) FROM public.post_likes WHERE created_at >= tp AND created_at < t0)),
      'messages', jsonb_build_array(
        (SELECT count(*) FROM public.messages WHERE created_at >= t0),
        (SELECT count(*) FROM public.messages WHERE created_at >= tp AND created_at < t0)),
      'adverts', jsonb_build_array(
        (SELECT count(*) FROM public.listings WHERE created_at >= t0),
        (SELECT count(*) FROM public.listings WHERE created_at >= tp AND created_at < t0)),
      'garage_cars', jsonb_build_array(
        (SELECT count(*) FROM public.garage_cars WHERE created_at >= t0),
        (SELECT count(*) FROM public.garage_cars WHERE created_at >= tp AND created_at < t0)),
      'swap_offers', jsonb_build_array(
        (SELECT count(*) FROM public.swap_deals WHERE created_at >= t0),
        (SELECT count(*) FROM public.swap_deals WHERE created_at >= tp AND created_at < t0)),
      'price_offers', jsonb_build_array(
        (SELECT count(*) FROM public.listing_offers WHERE created_at >= t0),
        (SELECT count(*) FROM public.listing_offers WHERE created_at >= tp AND created_at < t0)),
      'advert_views', jsonb_build_array(
        (SELECT count(*) FROM public.listing_views WHERE viewed_on >= d0),
        (SELECT count(*) FROM public.listing_views WHERE viewed_on >= p0 AND viewed_on < d0)),
      'shares', jsonb_build_array(
        (SELECT count(*) FROM public.content_shares WHERE day >= d0),
        (SELECT count(*) FROM public.content_shares WHERE day >= p0 AND day < d0))
    ),
    'daily', (
      SELECT coalesce(jsonb_agg(jsonb_build_object(
        'day', d.day,
        'visitors', (SELECT count(*) FROM sv WHERE sv.day = d.day),
        'views', (SELECT coalesce(sum(views), 0) FROM public.page_view_counts c WHERE c.day = d.day),
        'signups', (SELECT count(*) FROM pr WHERE (pr.created_at AT TIME ZONE 'Europe/London')::date = d.day),
        'active', coalesce((SELECT members FROM public.daily_active_members a WHERE a.day = d.day), 0),
        'posts', (SELECT count(*) FROM public.posts po WHERE (po.created_at AT TIME ZONE 'Europe/London')::date = d.day),
        'messages', (SELECT count(*) FROM public.messages m
                     WHERE m.created_at >= t0 AND (m.created_at AT TIME ZONE 'Europe/London')::date = d.day),
        'adverts', (SELECT count(*) FROM public.listings l WHERE (l.created_at AT TIME ZONE 'Europe/London')::date = d.day)
      ) ORDER BY d.day), '[]'::jsonb) FROM days d
    ),
    'hours', (
      SELECT coalesce(jsonb_agg(jsonb_build_object('hour', h, 'views',
        (SELECT coalesce(sum(views), 0) FROM public.page_view_counts c WHERE c.day >= d0 AND c.hour = h))
        ORDER BY h), '[]'::jsonb)
      FROM generate_series(0, 23) h
    ),
    'weekdays', (
      SELECT coalesce(jsonb_agg(jsonb_build_object('dow', w, 'visitors',
        (SELECT count(*) FROM sv WHERE sv.day >= d0 AND extract(isodow FROM sv.day) = w))
        ORDER BY w), '[]'::jsonb)
      FROM generate_series(1, 7) w
    ),
    'areas', (
      SELECT coalesce(jsonb_agg(x ORDER BY x.views DESC), '[]'::jsonb) FROM (
        SELECT area, sum(views) AS views,
          sum(views) FILTER (WHERE NOT member) AS guest_views
        FROM public.page_view_counts WHERE day >= d0 GROUP BY area) x
    ),
    'landings', (
      SELECT coalesce(jsonb_agg(x ORDER BY x.visitors DESC), '[]'::jsonb) FROM (
        SELECT landing, count(*) AS visitors,
          count(*) FILTER (WHERE pages = 1) AS one_page
        FROM sv WHERE day >= d0 GROUP BY landing) x
    ),
    'sources', (
      SELECT coalesce(jsonb_agg(x ORDER BY x.visitors DESC, x.signups DESC), '[]'::jsonb) FROM (
        SELECT coalesce(v.source, a.source) AS source,
          coalesce(v.visitors, 0) AS visitors,
          coalesce(v.guests, 0) AS guests,
          coalesce(v.pages, 0) AS pages,
          coalesce(v.one_page, 0) AS one_page,
          coalesce(v.secs, 0) AS secs,
          coalesce(a.signups, 0) AS signups,
          coalesce(a.cars, 0) AS cars,
          coalesce(a.adverts, 0) AS adverts,
          coalesce(a.posts, 0) AS posts,
          coalesce(a.messagers, 0) AS messagers,
          coalesce(a.active_7d, 0) AS active_7d
        FROM (
          SELECT source, count(*) AS visitors, count(*) FILTER (WHERE NOT member) AS guests,
            sum(pages) AS pages, count(*) FILTER (WHERE pages = 1) AS one_page,
            round(sum(extract(epoch FROM (last_seen - first_seen))))::bigint AS secs
          FROM sv WHERE day >= d0 GROUP BY source
        ) v
        FULL JOIN (
          SELECT source, count(*) AS signups,
            count(*) FILTER (WHERE has_car) AS cars,
            count(*) FILTER (WHERE has_advert) AS adverts,
            count(*) FILTER (WHERE has_post) AS posts,
            count(*) FILTER (WHERE has_message) AS messagers,
            count(*) FILTER (WHERE last_active_on > today - 7) AS active_7d
          FROM act GROUP BY source
        ) a ON a.source = v.source
      ) x
    ),
    'funnel', (
      SELECT jsonb_build_object(
        'visitors', (SELECT count(*) FROM sv WHERE day >= d0 AND NOT member),
        'signups', count(*),
        'cars', count(*) FILTER (WHERE has_car),
        'adverts', count(*) FILTER (WHERE has_advert),
        'posts', count(*) FILTER (WHERE has_post),
        'messagers', count(*) FILTER (WHERE has_message),
        'came_back', count(*) FILTER (WHERE last_active_on > today - 7)
      ) FROM act
    ),
    'campaigns', (
      SELECT coalesce(jsonb_agg(x ORDER BY x.visits DESC), '[]'::jsonb) FROM (
        SELECT campaign, source, sum(visits) AS visits FROM public.campaign_visits
        WHERE day >= d0 GROUP BY 1, 2 ORDER BY 3 DESC LIMIT 15) x
    ),
    'top_adverts', (
      SELECT coalesce(jsonb_agg(x ORDER BY x.views DESC), '[]'::jsonb) FROM (
        SELECT l.id, l.title, l.status, count(*) AS views
        FROM public.listing_views lv JOIN public.listings l ON l.id = lv.listing_id
        WHERE lv.viewed_on >= d0 GROUP BY l.id, l.title, l.status ORDER BY 4 DESC LIMIT 5) x
    ),
    'top_posts', (
      SELECT coalesce(jsonb_agg(x ORDER BY x.score DESC), '[]'::jsonb) FROM (
        SELECT po.id, left(regexp_replace(coalesce(po.body, ''), '\s+', ' ', 'g'), 80) AS body,
          po.category::text AS category, po.likes_count AS likes, po.comments_count AS comments,
          po.likes_count + 2 * po.comments_count AS score
        FROM public.posts po
        WHERE po.created_at >= t0 AND po.audience::text = 'public' AND po.group_id IS NULL
        ORDER BY 6 DESC LIMIT 5) x
    ),
    'post_types', (
      SELECT coalesce(jsonb_agg(x ORDER BY x.posts DESC), '[]'::jsonb) FROM (
        SELECT coalesce(category::text, 'other') AS category, count(*) AS posts,
          round(avg(likes_count + comments_count), 1) AS avg_engagement
        FROM public.posts WHERE created_at >= t0 GROUP BY 1) x
    ),
    'feedback', (SELECT count(*) FROM public.app_feedback WHERE created_at >= t0)
  ) INTO out;
  RETURN out;
END;
$$;
REVOKE ALL ON FUNCTION public.admin_analytics(int) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_analytics(int) TO authenticated;

COMMIT;
