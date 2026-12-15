-- Step 44: business service areas (customers come to us / we travel / both, covered and excluded areas,
-- booking and coverage links, reviewed coverage changes, honest "Covers your area" search).
-- Copy of drizzle/migrations/0091_business_service_areas.sql. Safe to re-run.
-- Rollback: drizzle/migrations/0091_business_service_areas_down.sql

-- Business service areas: how a business serves customers, where a mobile business really goes,
-- and a search that only says "Covers your area" when that's been confirmed.
-- Requires 0080, 0081 and 0082. Additive and reversible (0091_business_service_areas_down.sql).
--
-- * service_mode: 'premises' (customers come to us), 'mobile' (we travel to customers) or 'both'.
--   A mobile-only business never needs an address.
-- * covers_areas (already there) now holds only UK postcode areas ("GL", the whole area) or
--   districts ("GL52"). excluded_areas does the same for places it doesn't go; exclusions win.
-- * booking_url and coverage_url: the business's own booking/enquiry and "check your postcode" pages.
-- * Owners of a live business can't change how they serve customers, their postcode area,
--   coverage, nationwide flag or these links directly: those go through the existing reviewed changes, like the name.
-- * search_businesses_v2(): one search for the directory. "Covers your area" only when the
--   searched district (or its whole area) is in covers_areas and not excluded. A broad or partial
--   match on a mobile business is labelled "Check coverage", never "Covers your area".
--   Payment never changes the order; promoted is only a flag.

-- ---------- Columns ----------
ALTER TABLE public.businesses
  ADD COLUMN IF NOT EXISTS service_mode text NOT NULL DEFAULT 'premises',
  ADD COLUMN IF NOT EXISTS excluded_areas text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS booking_url text,
  ADD COLUMN IF NOT EXISTS coverage_url text;

ALTER TABLE public.businesses DROP CONSTRAINT IF EXISTS businesses_service_mode_check;
ALTER TABLE public.businesses ADD CONSTRAINT businesses_service_mode_check
  CHECK (service_mode IN ('premises', 'mobile', 'both'));
ALTER TABLE public.businesses DROP CONSTRAINT IF EXISTS businesses_service_links_check;
ALTER TABLE public.businesses ADD CONSTRAINT businesses_service_links_check CHECK (
  (booking_url IS NULL OR (booking_url ~ '^https://' AND char_length(booking_url) <= 500))
  AND (coverage_url IS NULL OR (coverage_url ~ '^https://' AND char_length(coverage_url) <= 500))
);

-- Existing businesses: a mobile mechanic, or one with coverage but no address, travels to customers.
UPDATE public.businesses SET service_mode = CASE
    WHEN category = 'mobile_mechanic' AND coalesce(btrim(address), '') = '' THEN 'mobile'
    WHEN cardinality(covers_areas) > 0 AND coalesce(btrim(address), '') = '' THEN 'mobile'
    WHEN category = 'mobile_mechanic' OR cardinality(covers_areas) > 0 THEN 'both'
    ELSE 'premises' END
  WHERE service_mode = 'premises';

-- ---------- Area lists: tidy and check when they change ----------
-- Turns "gl 52", "GL52 " into "GL52"; anything that isn't a postcode area or district is refused.
CREATE OR REPLACE FUNCTION private.clean_area_list(p_list text[], p_label text) RETURNS text[]
LANGUAGE plpgsql IMMUTABLE SET search_path = '' AS $$
DECLARE
  out text[] := '{}';
  item text;
  v text;
BEGIN
  FOREACH item IN ARRAY coalesce(p_list, '{}') LOOP
    v := upper(regexp_replace(coalesce(item, ''), '\s+', '', 'g'));
    CONTINUE WHEN v = '';
    IF v !~ '^[A-Z]{1,2}([0-9][0-9A-Z]?)?$' THEN
      RAISE EXCEPTION '% must be UK postcode areas or districts like GL or GL52 (not %)', p_label, item;
    END IF;
    IF NOT v = ANY (out) THEN out := out || v; END IF;
  END LOOP;
  IF cardinality(out) > 200 THEN RAISE EXCEPTION '% can list up to 200 places', p_label; END IF;
  RETURN out;
END; $$;

CREATE OR REPLACE FUNCTION private.check_business_areas() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF TG_OP = 'INSERT' OR NEW.covers_areas IS DISTINCT FROM OLD.covers_areas THEN
    NEW.covers_areas := private.clean_area_list(NEW.covers_areas, 'Areas you cover');
  END IF;
  IF TG_OP = 'INSERT' OR NEW.excluded_areas IS DISTINCT FROM OLD.excluded_areas THEN
    NEW.excluded_areas := private.clean_area_list(NEW.excluded_areas, 'Areas you don''t cover');
  END IF;
  RETURN NEW;
END; $$;
DROP TRIGGER IF EXISTS check_business_areas ON public.businesses;
CREATE TRIGGER check_business_areas BEFORE INSERT OR UPDATE ON public.businesses
  FOR EACH ROW EXECUTE FUNCTION private.check_business_areas();
REVOKE ALL ON FUNCTION private.check_business_areas() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.clean_area_list(text[], text) FROM PUBLIC, anon, authenticated;

-- ---------- Live businesses: coverage changes are reviewed ----------
CREATE OR REPLACE FUNCTION private.guard_business_coverage_edit() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  -- Admins, reviewed changes being applied, and server-side jobs are free.
  IF (SELECT auth.uid()) IS NULL OR private.is_revmate_admin((SELECT auth.uid()))
     OR current_setting('revmate.business_rpc', true) = 'on' THEN
    RETURN NEW;
  END IF;
  IF OLD.approval_status NOT IN ('draft', 'needs_changes') AND (
       NEW.service_mode IS DISTINCT FROM OLD.service_mode
       OR NEW.postcode_district IS DISTINCT FROM OLD.postcode_district
       OR NEW.covers_areas IS DISTINCT FROM OLD.covers_areas
       OR NEW.excluded_areas IS DISTINCT FROM OLD.excluded_areas
       OR NEW.serves_nationwide IS DISTINCT FROM OLD.serves_nationwide
       OR NEW.booking_url IS DISTINCT FROM OLD.booking_url
       OR NEW.coverage_url IS DISTINCT FROM OLD.coverage_url) THEN
    RAISE EXCEPTION 'Changes to how you serve customers on a business under review or live are checked first. Submit them for approval instead.';
  END IF;
  RETURN NEW;
END; $$;
DROP TRIGGER IF EXISTS guard_business_coverage_edit ON public.businesses;
CREATE TRIGGER guard_business_coverage_edit BEFORE UPDATE ON public.businesses
  FOR EACH ROW EXECUTE FUNCTION private.guard_business_coverage_edit();
REVOKE ALL ON FUNCTION private.guard_business_coverage_edit() FROM PUBLIC, anon, authenticated;

-- Same as 0080 plus the service fields.
CREATE OR REPLACE FUNCTION public.submit_business_revision(p_id uuid, p_fields jsonb) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  me uuid := (SELECT auth.uid());
  b public.businesses%ROWTYPE;
  allowed text[] := ARRAY['name', 'category', 'description', 'logo_url', 'website', 'address', 'phone', 'email', 'services',
    'service_mode', 'postcode_district', 'covers_areas', 'excluded_areas', 'serves_nationwide', 'booking_url', 'coverage_url'];
  cleaned jsonb := '{}'::jsonb;
  k text;
  new_id uuid;
BEGIN
  IF me IS NULL OR NOT private.is_active_account(me) THEN RAISE EXCEPTION 'Please log in'; END IF;
  SELECT * INTO b FROM public.businesses WHERE id = p_id;
  IF NOT FOUND OR b.owner_user_id IS DISTINCT FROM me THEN RAISE EXCEPTION 'Business not found'; END IF;
  IF b.approval_status <> 'approved' THEN
    RAISE EXCEPTION 'Only an approved business needs changes submitted for review';
  END IF;
  FOR k IN SELECT jsonb_object_keys(p_fields) LOOP
    IF k = ANY (allowed) THEN cleaned := cleaned || jsonb_build_object(k, p_fields -> k); END IF;
  END LOOP;
  IF cleaned = '{}'::jsonb THEN RAISE EXCEPTION 'No changes to submit'; END IF;
  IF cleaned ? 'name' AND char_length(btrim(cleaned ->> 'name')) NOT BETWEEN 2 AND 100 THEN RAISE EXCEPTION 'Name must be 2 to 100 characters'; END IF;
  IF cleaned ? 'description' AND char_length(coalesce(cleaned ->> 'description', '')) > 2000 THEN RAISE EXCEPTION 'Description is too long'; END IF;
  IF cleaned ? 'logo_url' AND coalesce(cleaned ->> 'logo_url', '') <> '' AND cleaned ->> 'logo_url' !~ '^https://' THEN RAISE EXCEPTION 'Logo must be an https link'; END IF;
  IF cleaned ? 'website' AND coalesce(cleaned ->> 'website', '') <> '' AND cleaned ->> 'website' !~ '^https://' THEN RAISE EXCEPTION 'Website must start with https://'; END IF;
  IF cleaned ? 'booking_url' AND coalesce(cleaned ->> 'booking_url', '') <> '' AND cleaned ->> 'booking_url' !~ '^https://' THEN RAISE EXCEPTION 'Booking link must start with https://'; END IF;
  IF cleaned ? 'coverage_url' AND coalesce(cleaned ->> 'coverage_url', '') <> '' AND cleaned ->> 'coverage_url' !~ '^https://' THEN RAISE EXCEPTION 'Coverage link must start with https://'; END IF;
  IF cleaned ? 'postcode_district' AND coalesce(cleaned ->> 'postcode_district', '') <> '' AND cleaned ->> 'postcode_district' !~ '^[A-Z]{1,2}[0-9][0-9A-Z]?$' THEN RAISE EXCEPTION 'Postcode area must look like GL52'; END IF;
  IF cleaned ? 'service_mode' AND cleaned ->> 'service_mode' NOT IN ('premises', 'mobile', 'both') THEN RAISE EXCEPTION 'Choose how you serve customers'; END IF;
  IF cleaned ? 'covers_areas' THEN
    cleaned := jsonb_set(cleaned, '{covers_areas}', to_jsonb(private.clean_area_list(ARRAY(SELECT jsonb_array_elements_text(cleaned -> 'covers_areas')), 'Areas you cover')));
  END IF;
  IF cleaned ? 'excluded_areas' THEN
    cleaned := jsonb_set(cleaned, '{excluded_areas}', to_jsonb(private.clean_area_list(ARRAY(SELECT jsonb_array_elements_text(cleaned -> 'excluded_areas')), 'Areas you don''t cover')));
  END IF;
  UPDATE public.business_revisions SET status = 'withdrawn', reviewed_at = now() WHERE business_id = p_id AND status = 'pending';
  INSERT INTO public.business_revisions (business_id, proposed, submitted_by) VALUES (p_id, cleaned, me) RETURNING id INTO new_id;
  PERFORM private.log_business_event(p_id, 'revision', 'approved', 'changes submitted', NULL);
  RETURN new_id;
END; $$;

-- Same as 0080 plus the service fields.
CREATE OR REPLACE FUNCTION public.admin_review_revision(p_revision uuid, p_decision text, p_reason text DEFAULT NULL) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  me uuid := (SELECT auth.uid());
  r public.business_revisions%ROWTYPE;
  p jsonb;
BEGIN
  IF me IS NULL OR NOT private.is_revmate_admin(me) THEN RAISE EXCEPTION 'Admins only'; END IF;
  IF p_decision NOT IN ('approved', 'rejected') THEN RAISE EXCEPTION 'Decision must be approved or rejected'; END IF;
  IF p_decision = 'rejected' AND char_length(btrim(coalesce(p_reason, ''))) < 3 THEN RAISE EXCEPTION 'Give the owner a reason'; END IF;
  SELECT * INTO r FROM public.business_revisions WHERE id = p_revision FOR UPDATE;
  IF NOT FOUND OR r.status <> 'pending' THEN RAISE EXCEPTION 'Change not found or already reviewed'; END IF;
  p := r.proposed;
  IF p_decision = 'approved' THEN
    PERFORM set_config('revmate.business_rpc', 'on', true);
    UPDATE public.businesses SET
      name = CASE WHEN p ? 'name' THEN btrim(p ->> 'name') ELSE name END,
      category = CASE WHEN p ? 'category' THEN p ->> 'category' ELSE category END,
      description = CASE WHEN p ? 'description' THEN p ->> 'description' ELSE description END,
      logo_url = CASE WHEN p ? 'logo_url' THEN nullif(p ->> 'logo_url', '') ELSE logo_url END,
      website = CASE WHEN p ? 'website' THEN nullif(p ->> 'website', '') ELSE website END,
      address = CASE WHEN p ? 'address' THEN nullif(p ->> 'address', '') ELSE address END,
      phone = CASE WHEN p ? 'phone' THEN nullif(p ->> 'phone', '') ELSE phone END,
      email = CASE WHEN p ? 'email' THEN nullif(p ->> 'email', '') ELSE email END,
      services = CASE WHEN p ? 'services' THEN ARRAY(SELECT jsonb_array_elements_text(p -> 'services')) ELSE services END,
      service_mode = CASE WHEN p ? 'service_mode' THEN p ->> 'service_mode' ELSE service_mode END,
      postcode_district = CASE WHEN p ? 'postcode_district' THEN nullif(p ->> 'postcode_district', '') ELSE postcode_district END,
      covers_areas = CASE WHEN p ? 'covers_areas' THEN ARRAY(SELECT jsonb_array_elements_text(p -> 'covers_areas')) ELSE covers_areas END,
      excluded_areas = CASE WHEN p ? 'excluded_areas' THEN ARRAY(SELECT jsonb_array_elements_text(p -> 'excluded_areas')) ELSE excluded_areas END,
      serves_nationwide = CASE WHEN p ? 'serves_nationwide' THEN (p ->> 'serves_nationwide')::boolean ELSE serves_nationwide END,
      booking_url = CASE WHEN p ? 'booking_url' THEN nullif(p ->> 'booking_url', '') ELSE booking_url END,
      coverage_url = CASE WHEN p ? 'coverage_url' THEN nullif(p ->> 'coverage_url', '') ELSE coverage_url END
    WHERE id = r.business_id;
  END IF;
  UPDATE public.business_revisions SET status = p_decision, reason = p_reason, reviewed_by = me, reviewed_at = now() WHERE id = p_revision;
  PERFORM private.log_business_event(r.business_id, 'revision', 'changes submitted', p_decision, p_reason);
END; $$;

-- ---------- Search ----------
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

CREATE OR REPLACE FUNCTION public.business_service_areas_ready() RETURNS boolean
LANGUAGE sql STABLE SET search_path = '' AS $$ SELECT true $$;
GRANT EXECUTE ON FUNCTION public.business_service_areas_ready() TO anon, authenticated;
