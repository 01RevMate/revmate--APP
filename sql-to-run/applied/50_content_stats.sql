-- 0097 Content stats: how your own posts and adverts are doing.
--
--   * content_shares: who tapped Share on a post or advert, once per member
--     per item per day (so one person tapping ten times counts once).
--   * content_link_visits: visits that arrived through a shared link
--     (?via=…), counted per item per day. No personal data at all.
--   * my_content_stats(kind, target): the numbers for ONE of your own posts
--     or adverts. Returns nothing for anyone else's.
--
-- Nothing existing is changed or deleted. Safe to re-run.

BEGIN;

-- Lets the counts below look up one post or advert quickly.
CREATE INDEX IF NOT EXISTS post_impressions_post_idx ON public.post_impressions (post_id);
CREATE INDEX IF NOT EXISTS posts_listing_id_idx ON public.posts (listing_id) WHERE listing_id IS NOT NULL;

-- ---------- Shares ----------
CREATE TABLE IF NOT EXISTS public.content_shares (
  kind text NOT NULL CHECK (kind IN ('post', 'listing')),
  target_id uuid NOT NULL,
  sharer_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  day date NOT NULL DEFAULT current_date,
  PRIMARY KEY (kind, target_id, sharer_id, day)
);
ALTER TABLE public.content_shares ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.content_shares FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.content_shares TO service_role;

CREATE OR REPLACE FUNCTION public.record_content_share(p_kind text, p_target uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  me uuid := (SELECT auth.uid());
BEGIN
  IF me IS NULL OR p_target IS NULL THEN
    RETURN;
  END IF;
  IF p_kind = 'post' THEN
    IF NOT EXISTS (SELECT 1 FROM public.posts WHERE id = p_target) THEN RETURN; END IF;
  ELSIF p_kind = 'listing' THEN
    IF NOT EXISTS (SELECT 1 FROM public.listings WHERE id = p_target) THEN RETURN; END IF;
  ELSE
    RETURN;
  END IF;
  INSERT INTO public.content_shares (kind, target_id, sharer_id)
  VALUES (p_kind, p_target, me)
  ON CONFLICT DO NOTHING;
END;
$$;
REVOKE ALL ON FUNCTION public.record_content_share(text, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.record_content_share(text, uuid) TO authenticated;

-- ---------- Visits from shared links ----------
CREATE TABLE IF NOT EXISTS public.content_link_visits (
  kind text NOT NULL CHECK (kind IN ('post', 'listing')),
  target_id uuid NOT NULL,
  day date NOT NULL DEFAULT current_date,
  visits int NOT NULL DEFAULT 0,
  PRIMARY KEY (kind, target_id, day)
);
ALTER TABLE public.content_link_visits ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.content_link_visits FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.content_link_visits TO service_role;

CREATE OR REPLACE FUNCTION public.record_content_link_visit(p_kind text, p_target uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF p_target IS NULL THEN
    RETURN;
  END IF;
  IF p_kind = 'post' THEN
    IF NOT EXISTS (SELECT 1 FROM public.posts WHERE id = p_target) THEN RETURN; END IF;
  ELSIF p_kind = 'listing' THEN
    IF NOT EXISTS (SELECT 1 FROM public.listings WHERE id = p_target) THEN RETURN; END IF;
  ELSE
    RETURN;
  END IF;
  INSERT INTO public.content_link_visits (kind, target_id, visits)
  VALUES (p_kind, p_target, 1)
  ON CONFLICT (kind, target_id, day) DO UPDATE SET visits = public.content_link_visits.visits + 1;
END;
$$;
REVOKE ALL ON FUNCTION public.record_content_link_visit(text, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.record_content_link_visit(text, uuid) TO anon, authenticated;

-- ---------- Your own stats ----------
CREATE OR REPLACE FUNCTION public.my_content_stats(p_kind text, p_target uuid)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  me uuid := (SELECT auth.uid());
  owner uuid;
  result jsonb;
BEGIN
  IF me IS NULL OR p_target IS NULL THEN
    RETURN NULL;
  END IF;

  IF p_kind = 'post' THEN
    SELECT user_id INTO owner FROM public.posts WHERE id = p_target;
    IF owner IS DISTINCT FROM me THEN RETURN NULL; END IF;
    SELECT jsonb_build_object(
      'people_reached', (SELECT count(*) FROM public.post_impressions i
                         WHERE i.post_id = p_target AND i.user_id <> me),
      'shares', (SELECT count(*) FROM public.content_shares s
                 WHERE s.kind = 'post' AND s.target_id = p_target AND s.sharer_id <> me),
      'own_shares', (SELECT count(*) FROM public.content_shares s
                     WHERE s.kind = 'post' AND s.target_id = p_target AND s.sharer_id = me),
      'link_visits', (SELECT coalesce(sum(v.visits), 0) FROM public.content_link_visits v
                      WHERE v.kind = 'post' AND v.target_id = p_target)
    ) INTO result;
    RETURN result;
  END IF;

  IF p_kind = 'listing' THEN
    SELECT user_id INTO owner FROM public.listings WHERE id = p_target;
    IF owner IS DISTINCT FROM me THEN RETURN NULL; END IF;
    SELECT jsonb_build_object(
      'people', (SELECT count(DISTINCT lv.viewer_id) FROM public.listing_views lv
                 WHERE lv.listing_id = p_target),
      'views_7d', (SELECT count(*) FROM public.listing_views lv
                   WHERE lv.listing_id = p_target AND lv.viewed_on > current_date - 7),
      'daily', (SELECT coalesce(jsonb_agg(jsonb_build_object('day', d.day, 'views', d.views) ORDER BY d.day), '[]'::jsonb)
                FROM (
                  SELECT g.day::date AS day,
                         (SELECT count(*) FROM public.listing_views lv
                          WHERE lv.listing_id = p_target AND lv.viewed_on = g.day::date) AS views
                  FROM generate_series(current_date - 6, current_date, interval '1 day') AS g(day)
                ) d),
      'feed_reach', (SELECT count(DISTINCT i.user_id) FROM public.post_impressions i
                     JOIN public.posts p ON p.id = i.post_id
                     WHERE p.listing_id = p_target AND i.user_id <> me),
      'shares', (SELECT count(*) FROM public.content_shares s
                 WHERE s.kind = 'listing' AND s.target_id = p_target AND s.sharer_id <> me),
      'own_shares', (SELECT count(*) FROM public.content_shares s
                     WHERE s.kind = 'listing' AND s.target_id = p_target AND s.sharer_id = me),
      'link_visits', (SELECT coalesce(sum(v.visits), 0) FROM public.content_link_visits v
                      WHERE v.kind = 'listing' AND v.target_id = p_target)
    ) INTO result;
    RETURN result;
  END IF;

  RETURN NULL;
END;
$$;
REVOKE ALL ON FUNCTION public.my_content_stats(text, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.my_content_stats(text, uuid) TO authenticated;

COMMIT;
