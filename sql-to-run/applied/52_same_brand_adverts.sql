-- Step 52: Same Brand / My Car feeds include adverts for all your garage makes.
-- Copy of drizzle/migrations/0099_same_brand_adverts.sql. Safe to re-run.

-- 0099 Same Brand / My Car: adverts posted without a garage car.
--
-- Since sellers no longer need to add a car to their garage first, some For
-- Sale posts have no "posted as" car, so Same Brand and My Car could never
-- match them. This adds one extra way to match: the advert's own make (and
-- model, for My Car). Everything else in the feed is unchanged: same scopes,
-- same visibility (public, not in groups, published), same ordering and paging.
-- The function stays SECURITY INVOKER, so adverts are only seen as RLS allows.
--
-- Only replaces public.community_feed(); no data changed. Safe to re-run.

BEGIN;

CREATE OR REPLACE FUNCTION public.community_feed(
  filter_scope text DEFAULT 'all',
  filter_car uuid DEFAULT NULL,
  filter_category text DEFAULT 'all',
  page_offset integer DEFAULT 0
)
RETURNS SETOF public.posts
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = ''
AS $$
  SELECT p.*
  FROM public.posts p
  WHERE p.moderation_status = 'published'
    AND (filter_category = 'all' OR p.category::text = filter_category)
    AND CASE
      WHEN filter_scope = 'friends' THEN
        p.group_id IS NULL
        AND (SELECT auth.uid()) IS NOT NULL
        AND (
          p.user_id = (SELECT auth.uid())
          OR private.is_following((SELECT auth.uid()), p.user_id)
        )
      WHEN filter_scope = 'my_groups' THEN
        p.audience = 'public'
        AND p.group_id IS NOT NULL
        AND (SELECT auth.uid()) IS NOT NULL
        AND private.group_rank(p.group_id) >= 1
      WHEN filter_scope IN ('my_car', 'same_brand') THEN
        p.group_id IS NULL
        AND p.audience = 'public'
        AND (EXISTS (
          SELECT 1
          FROM public.garage_cars posted
          JOIN public.garage_cars owned
            ON lower(btrim(owned.make)) = lower(btrim(posted.make))
          WHERE posted.id = p.posted_as_garage_car_id
            AND owned.user_id = (SELECT auth.uid())
            AND owned.ownership_status = 'current'
            AND (filter_car IS NULL OR owned.id = filter_car)
            AND (
              filter_scope = 'same_brand'
              OR lower(btrim(owned.model)) = lower(btrim(posted.model))
            )
        )
        OR EXISTS (
          -- Adverts posted without a garage car still match on the advert's own make/model.
          SELECT 1
          FROM public.listings l
          LEFT JOIN public.cars c ON c.id = l.car_id
          JOIN public.garage_cars owned
            ON lower(btrim(owned.make)) = lower(btrim(coalesce(nullif(btrim(l.make), ''), c.make)))
          WHERE p.posted_as_garage_car_id IS NULL
            AND l.id = p.listing_id
            AND owned.user_id = (SELECT auth.uid())
            AND owned.ownership_status = 'current'
            AND (filter_car IS NULL OR owned.id = filter_car)
            AND (
              filter_scope = 'same_brand'
              OR lower(btrim(owned.model)) = lower(btrim(coalesce(nullif(btrim(l.model), ''), c.model)))
            )
        ))
      WHEN filter_scope = 'popular' THEN
        p.group_id IS NULL
        AND p.audience = 'public'
        AND p.created_at > now() - interval '7 days'
      WHEN filter_scope = 'all' THEN
        p.group_id IS NULL
        AND p.audience = 'public'
      ELSE false
    END
  ORDER BY
    CASE WHEN filter_scope = 'popular' THEN p.likes_count ELSE 0 END DESC,
    p.created_at DESC,
    p.id DESC
  LIMIT 30 OFFSET greatest(0, least(page_offset, 10000));
$$;

COMMIT;
