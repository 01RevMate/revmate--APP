-- Rollback only the search behaviour; preserve all business records and service text.
CREATE OR REPLACE FUNCTION public.search_businesses_v2(
  p_query text DEFAULT NULL,
  p_categories text[] DEFAULT NULL,
  p_area text DEFAULT NULL,
  -- false: only businesses based near, covering, or possibly covering the area. true: all of the UK.
  p_all_uk boolean DEFAULT false,
  p_min_rating numeric DEFAULT 0,
  p_trusted_only boolean DEFAULT false,
  p_open_now boolean DEFAULT false,
  p_sort text DEFAULT 'best',
  p_limit integer DEFAULT 24,
  p_offset integer DEFAULT 0,
  p_intent text[] DEFAULT NULL
) RETURNS TABLE (
  id uuid, name text, category text, description text, town text, postcode_district text,
  logo_url text, photo_url text, verified boolean, rating_avg numeric, reviews_count integer,
  rating_score numeric, trust_level text, service_mode text, serves_nationwide boolean,
  promoted boolean, coverage text, match_tier integer, opening_hours jsonb, services text[],
  phone text, website text, booking_url text, coverage_url text, address text,
  searched_district text, total_count bigint
)
LANGUAGE sql STABLE SET search_path = '' AS $$
  WITH raw AS (
    SELECT upper(regexp_replace(coalesce(p_area, ''), '\s+', '', 'g')) AS compact,
           nullif(lower(btrim(coalesce(p_area, ''))), '') AS area_lc,
           nullif(lower(btrim(coalesce(p_query, ''))), '') AS q
  ), params AS (
    SELECT
      r.area_lc, r.q,
      -- A full postcode or a district gives a district; a bare area (GL) is broad; anything else is a town.
      CASE WHEN r.compact ~ '^[A-Z]{1,2}[0-9][0-9A-Z]?[0-9][A-Z]{2}$'
             THEN regexp_replace(r.compact, '[0-9][A-Z]{2}$', '')
           WHEN r.compact ~ '^[A-Z]{1,2}[0-9][0-9A-Z]?$' THEN r.compact END AS district,
      CASE WHEN r.compact ~ '^[A-Z]{1,2}[0-9]' THEN substring(r.compact FROM '^[A-Z]{1,2}')
           WHEN r.compact ~ '^[A-Z]{1,2}$' THEN r.compact END AS pc_area,
      (r.compact <> '' AND r.compact !~ '^[A-Z]{1,2}([0-9][0-9A-Z]?([0-9][A-Z]{2})?)?$') AS is_town,
      CASE WHEN r.q IS NULL THEN '{}'::text[]
           ELSE ARRAY(SELECT w FROM regexp_split_to_table(r.q, '[^a-z0-9]+') w
                      WHERE char_length(w) >= 3 OR w IN ('ev', 'mot', 'ac')) END AS words,
      lower(to_char(now() AT TIME ZONE 'Europe/London', 'Dy')) AS dow,
      (now() AT TIME ZONE 'Europe/London')::time AS now_time
    FROM raw r
  ), base AS (
    SELECT b.*, pr.district, pr.pc_area, pr.is_town, pr.area_lc, pr.words, pr.q,
      b.service_mode IN ('premises', 'both') AS has_site,
      b.service_mode IN ('mobile', 'both') AS travels,
      (pr.district IS NOT NULL AND (pr.district = ANY (b.excluded_areas) OR pr.pc_area = ANY (b.excluded_areas))) AS excluded,
      (pr.district IS NOT NULL AND (pr.district = ANY (b.covers_areas) OR pr.pc_area = ANY (b.covers_areas))) AS listed,
      EXISTS (SELECT 1 FROM unnest(b.covers_areas) c WHERE substring(c FROM '^[A-Z]{1,2}') = pr.pc_area) AS near_listed,
      (pr.area_lc IS NOT NULL AND lower(coalesce(b.town, '')) LIKE pr.area_lc || '%') AS town_match
    FROM public.businesses b CROSS JOIN params pr
    WHERE b.status = 'active'
  ), scored AS (
    SELECT s.*,
      CASE
        WHEN s.district IS NULL AND s.pc_area IS NULL AND NOT s.is_town THEN NULL
        WHEN s.excluded THEN 'excluded'
        WHEN s.has_site AND s.district IS NOT NULL AND s.postcode_district = s.district THEN 'based_here'
        WHEN s.travels AND s.listed THEN 'covers'
        WHEN s.has_site AND s.pc_area IS NOT NULL AND substring(coalesce(s.postcode_district, '') FROM '^[A-Z]{1,2}') = s.pc_area THEN 'based_nearby'
        WHEN s.has_site AND s.is_town AND s.town_match THEN 'based_nearby'
        WHEN s.travels AND (s.near_listed OR s.town_match
             OR (s.pc_area IS NOT NULL AND substring(coalesce(s.postcode_district, '') FROM '^[A-Z]{1,2}') = s.pc_area)) THEN 'check'
        WHEN s.serves_nationwide THEN 'nationwide'
        ELSE NULL
      END AS coverage,
      CASE WHEN s.q IS NULL THEN 0 ELSE
        (CASE WHEN lower(s.name) LIKE '%' || s.q || '%' THEN 6 ELSE 0 END)
        + (CASE WHEN p_intent IS NOT NULL AND s.category = ANY (p_intent) THEN 3 ELSE 0 END)
        + coalesce((SELECT sum(
            CASE WHEN lower(s.name) LIKE '%' || w || '%' THEN 3
                 WHEN lower(array_to_string(s.services, ' ')) LIKE '%' || w || '%' THEN 2
                 WHEN lower(s.description) LIKE '%' || w || '%' THEN 1
                 WHEN w IN ('mobile', 'travel', 'home') AND s.service_mode IN ('mobile', 'both') THEN 1
                 ELSE 0 END) FROM unnest(s.words) w), 0)
      END AS relevance,
      CASE WHEN jsonb_typeof(s.opening_hours -> (SELECT dow FROM params)) = 'object'
             AND (s.opening_hours -> (SELECT dow FROM params) ->> 'open') ~ '^[0-2][0-9]:[0-5][0-9]$'
             AND (s.opening_hours -> (SELECT dow FROM params) ->> 'close') ~ '^[0-2][0-9]:[0-5][0-9]$'
           THEN (SELECT now_time FROM params) >= (s.opening_hours -> (SELECT dow FROM params) ->> 'open')::time
                AND (SELECT now_time FROM params) < (s.opening_hours -> (SELECT dow FROM params) ->> 'close')::time
           ELSE false END AS open_now
    FROM base s
  ), filtered AS (
    SELECT f.*,
      CASE f.coverage WHEN 'based_here' THEN 0 WHEN 'covers' THEN 1 WHEN 'based_nearby' THEN 2
        WHEN 'check' THEN 3 WHEN 'nationwide' THEN 4 ELSE 5 END AS area_tier
    FROM scored f
    WHERE (f.q IS NULL OR f.relevance > 0)
      AND (p_categories IS NULL OR cardinality(p_categories) = 0 OR f.category = ANY (p_categories))
      AND (coalesce(p_all_uk, false) OR f.coverage IS DISTINCT FROM 'excluded')
      AND (coalesce(p_all_uk, false) OR f.district IS NULL AND f.pc_area IS NULL AND NOT f.is_town OR f.coverage IS NOT NULL)
      AND (coalesce(p_min_rating, 0) <= 0 OR (f.reviews_count > 0 AND f.rating_avg >= p_min_rating))
      AND (NOT coalesce(p_trusted_only, false) OR f.trust_level = 'trusted')
      AND (NOT coalesce(p_open_now, false) OR f.open_now)
  )
  SELECT f.id, f.name, f.category, f.description, f.town, f.postcode_district, f.logo_url,
    coalesce((SELECT ph.url FROM public.business_photos ph
              WHERE ph.business_id = f.id AND ph.source = 'business' AND ph.review_status = 'approved'
              ORDER BY ph.position, ph.created_at LIMIT 1), f.logo_url) AS photo_url,
    f.verified, f.rating_avg, f.reviews_count, f.rating_score, f.trust_level, f.service_mode,
    f.serves_nationwide, (f.promoted_until IS NOT NULL AND f.promoted_until > now()) AS promoted,
    CASE WHEN f.coverage = 'excluded' THEN NULL ELSE f.coverage END AS coverage, f.area_tier AS match_tier,
    f.opening_hours, f.services, f.phone, f.website, f.booking_url, f.coverage_url,
    CASE WHEN f.service_mode <> 'mobile' THEN nullif(btrim(f.address), '') END AS address,
    f.district AS searched_district, count(*) OVER () AS total_count
  FROM filtered f
  ORDER BY
    CASE WHEN p_sort = 'rating' THEN NULL ELSE f.area_tier END ASC NULLS LAST,
    CASE WHEN p_sort = 'rating' THEN f.rating_score END DESC NULLS LAST,
    f.relevance DESC,
    f.rating_score DESC,
    f.verified DESC,
    f.reviews_count DESC,
    f.created_at ASC,
    f.id ASC
  LIMIT least(greatest(coalesce(p_limit, 24), 1), 50)
  OFFSET greatest(coalesce(p_offset, 0), 0)
$$;
GRANT EXECUTE ON FUNCTION public.search_businesses_v2(text, text[], text, boolean, numeric, boolean, boolean, text, integer, integer, text[])
  TO anon, authenticated;

DROP FUNCTION IF EXISTS public.business_service_categories(text[]);
