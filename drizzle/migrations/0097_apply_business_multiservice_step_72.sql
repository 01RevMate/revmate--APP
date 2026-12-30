-- Review and run after 0091; no data writes. Rollback: drizzle/migrations/0118_business_multiservice_down.sql.
-- 0118: Match all declared services, preserving the main category and existing coverage/RLS.
-- No rows or permissions on existing tables are modified. Requires 0091.
CREATE OR REPLACE FUNCTION public.business_service_categories(p_services text[])
RETURNS text[] LANGUAGE sql IMMUTABLE SECURITY INVOKER SET search_path = '' AS $$
  SELECT coalesce(array_agg(DISTINCT catalog.category ORDER BY catalog.category), '{}'::text[])
  FROM unnest(coalesce(p_services, '{}'::text[])) AS service(name)
  JOIN (VALUES
      ('12v battery', 'auto_electrician'),
      ('12v battery', 'garage'),
      ('12v battery', 'mobile_mechanic'),
      ('12v battery replacement', 'auto_electrician'),
      ('12v battery replacement', 'garage'),
      ('12v battery replacement', 'mobile_mechanic'),
      ('ac regas', 'air_con'),
      ('accessories', 'accessories'),
      ('accident recovery', 'recovery'),
      ('accident repair', 'bodywork'),
      ('air con', 'air_con'),
      ('air con re-gas', 'air_con'),
      ('air con regas', 'air_con'),
      ('air conditioning', 'air_con'),
      ('air conditioning repairs', 'air_con'),
      ('alignment', 'alignment'),
      ('alloy refurb', 'wheel_refurb'),
      ('alloy repair', 'wheel_refurb'),
      ('alloy wheel refurbishment', 'wheel_refurb'),
      ('alloy wheel repairs', 'wheel_refurb'),
      ('alloys', 'wheel_refurb'),
      ('alternator replacement', 'auto_electrician'),
      ('alternator replacement', 'garage'),
      ('alternator replacement', 'mobile_mechanic'),
      ('android auto', 'auto_electrician'),
      ('android auto', 'car_audio'),
      ('android auto retrofit', 'auto_electrician'),
      ('android auto retrofit', 'car_audio'),
      ('apple carplay', 'auto_electrician'),
      ('apple carplay', 'car_audio'),
      ('apple carplay retrofit', 'auto_electrician'),
      ('apple carplay retrofit', 'car_audio'),
      ('audio & dashcams', 'car_audio'),
      ('audio installation', 'car_audio'),
      ('auto electrical repairs', 'auto_electrician'),
      ('auto electrician', 'auto_electrician'),
      ('auto electrics', 'auto_electrician'),
      ('batteries', 'auto_electrician'),
      ('batteries', 'garage'),
      ('batteries', 'mobile_mechanic'),
      ('battery fitting', 'auto_electrician'),
      ('battery fitting', 'garage'),
      ('battery fitting', 'mobile_mechanic'),
      ('battery health report', 'ev_specialist'),
      ('battery replacement', 'auto_electrician'),
      ('battery replacement', 'garage'),
      ('battery replacement', 'mobile_mechanic'),
      ('bmw coding', 'auto_electrician'),
      ('body repairs', 'bodywork'),
      ('bodyshop', 'bodywork'),
      ('bodywork', 'bodywork'),
      ('bodywork & paint', 'bodywork'),
      ('brake pads and discs', 'garage'),
      ('brake pads and discs', 'mobile_mechanic'),
      ('brake repair', 'garage'),
      ('brake repair', 'mobile_mechanic'),
      ('brake repairs', 'garage'),
      ('brake repairs', 'mobile_mechanic'),
      ('brake servicing', 'garage'),
      ('brake servicing', 'mobile_mechanic'),
      ('brakes', 'garage'),
      ('brakes', 'mobile_mechanic'),
      ('brakes and tyres for evs', 'ev_specialist'),
      ('brakes and tyres for evs', 'tyres'),
      ('breakdown recovery', 'recovery'),
      ('breakers & salvage', 'breakers'),
      ('breaking cars', 'breakers'),
      ('car & van hire', 'car_hire'),
      ('car accessories', 'accessories'),
      ('car audio', 'car_audio'),
      ('car breakers', 'breakers'),
      ('car coding', 'auto_electrician'),
      ('car dealership', 'dealer'),
      ('car diagnostics', 'diagnostics'),
      ('car finance', 'finance'),
      ('car hire', 'car_hire'),
      ('car insurance', 'insurance'),
      ('car parts', 'parts'),
      ('car repairs', 'garage'),
      ('car repairs', 'mobile_mechanic'),
      ('car sales', 'dealer'),
      ('car servicing', 'garage'),
      ('car servicing', 'mobile_mechanic'),
      ('car storage', 'storage'),
      ('car transport', 'transport'),
      ('car wash', 'car_wash'),
      ('car wash', 'detailing'),
      ('carplay', 'auto_electrician'),
      ('carplay', 'car_audio'),
      ('carplay & android auto retrofits', 'auto_electrician'),
      ('carplay & android auto retrofits', 'car_audio'),
      ('carplay and android auto', 'auto_electrician'),
      ('carplay and android auto', 'car_audio'),
      ('carplay retrofit', 'auto_electrician'),
      ('carplay retrofit', 'car_audio'),
      ('carplay retrofits', 'auto_electrician'),
      ('carplay retrofits', 'car_audio'),
      ('ceramic coating', 'wraps'),
      ('charging faults', 'ev_specialist'),
      ('classic car restoration', 'restoration'),
      ('classic restoration', 'restoration'),
      ('clutch', 'clutch_gearbox'),
      ('clutch & gearbox', 'clutch_gearbox'),
      ('clutch replacement', 'clutch_gearbox'),
      ('clutches', 'clutch_gearbox'),
      ('coding', 'auto_electrician'),
      ('coding & programming', 'auto_electrician'),
      ('coding and diagnostics', 'auto_electrician'),
      ('coding and programming', 'auto_electrician'),
      ('coolant leaks', 'garage'),
      ('coolant leaks', 'mobile_mechanic'),
      ('cooling repairs', 'garage'),
      ('cooling repairs', 'mobile_mechanic'),
      ('cooling system repairs', 'garage'),
      ('cooling system repairs', 'mobile_mechanic'),
      ('dashcam fitting', 'car_audio'),
      ('dashcams', 'car_audio'),
      ('dashcams & trackers', 'car_audio'),
      ('dent repair', 'smart_repair'),
      ('detailing', 'car_wash'),
      ('detailing', 'detailing'),
      ('detailing & valeting', 'car_wash'),
      ('detailing & valeting', 'detailing'),
      ('diagnostic', 'diagnostics'),
      ('diagnostic tests', 'diagnostics'),
      ('diagnostics', 'diagnostics'),
      ('driving lessons', 'driving_school'),
      ('driving school', 'driving_school'),
      ('ecu coding', 'auto_electrician'),
      ('ecu remapping', 'tuning'),
      ('ecu software updates', 'auto_electrician'),
      ('ecu tuning', 'tuning'),
      ('electric car servicing', 'ev_specialist'),
      ('electrical fault finding', 'auto_electrician'),
      ('electrical repairs', 'auto_electrician'),
      ('engine repairs', 'garage'),
      ('engine work', 'garage'),
      ('ev and hybrid servicing', 'ev_specialist'),
      ('ev battery diagnostics', 'ev_specialist'),
      ('ev brakes', 'ev_specialist'),
      ('ev brakes', 'tyres'),
      ('ev charger installation', 'ev_charger_installer'),
      ('ev charger installer', 'ev_charger_installer'),
      ('ev chargers', 'ev_charger_installer'),
      ('ev charging fault', 'ev_specialist'),
      ('ev charging fault diagnosis', 'ev_specialist'),
      ('ev charging repairs', 'ev_specialist'),
      ('ev diagnostics', 'ev_specialist'),
      ('ev servicing', 'ev_specialist'),
      ('ev specialist', 'ev_specialist'),
      ('ev tyres', 'ev_specialist'),
      ('ev tyres', 'tyres'),
      ('evs and hybrids', 'ev_specialist'),
      ('exhaust', 'exhaust_centre'),
      ('exhaust fitting', 'exhaust_centre'),
      ('exhaust repairs', 'exhaust_centre'),
      ('exhausts', 'exhaust_centre'),
      ('fault code reading', 'diagnostics'),
      ('fault diagnosis', 'diagnostics'),
      ('fault finding', 'diagnostics'),
      ('flatbed', 'recovery'),
      ('fuel injection', 'garage'),
      ('fuel pump repairs', 'garage'),
      ('fuel system repairs', 'garage'),
      ('full service', 'garage'),
      ('full service', 'mobile_mechanic'),
      ('gearbox', 'clutch_gearbox'),
      ('gearbox repairs', 'clutch_gearbox'),
      ('general repairs', 'garage'),
      ('general repairs', 'mobile_mechanic'),
      ('glass replacement', 'windscreen'),
      ('high voltage diagnostics', 'ev_specialist'),
      ('high-voltage battery checks', 'ev_specialist'),
      ('high-voltage ev diagnostics', 'ev_specialist'),
      ('home charger installation', 'ev_charger_installer'),
      ('home ev chargers', 'ev_charger_installer'),
      ('hybrid servicing', 'ev_specialist'),
      ('infotainment repairs', 'auto_electrician'),
      ('infotainment repairs', 'car_audio'),
      ('infotainment retrofits', 'auto_electrician'),
      ('infotainment retrofits', 'car_audio'),
      ('infotainment upgrades', 'auto_electrician'),
      ('infotainment upgrades', 'car_audio'),
      ('insurance', 'insurance'),
      ('interim service', 'garage'),
      ('interim service', 'mobile_mechanic'),
      ('jump starts', 'recovery'),
      ('mechanical repairs', 'garage'),
      ('mechanical repairs', 'mobile_mechanic'),
      ('minor dents', 'smart_repair'),
      ('mobile ev servicing', 'ev_specialist'),
      ('module coding', 'auto_electrician'),
      ('mot', 'mot_centre'),
      ('mot centre', 'mot_centre'),
      ('mot testing', 'mot_centre'),
      ('motorway recovery', 'recovery'),
      ('mots', 'mot_centre'),
      ('number plates', 'number_plates'),
      ('obd diagnostics', 'diagnostics'),
      ('paint correction', 'car_wash'),
      ('paint correction', 'detailing'),
      ('paint protection film', 'wraps'),
      ('paint repairs', 'bodywork'),
      ('paintless dent repair', 'smart_repair'),
      ('parts', 'parts'),
      ('parts supplier', 'parts'),
      ('parts supply', 'parts'),
      ('performance tuning', 'tuning'),
      ('polishing', 'car_wash'),
      ('polishing', 'detailing'),
      ('ppf', 'wraps'),
      ('pre-purchase inspection', 'inspection'),
      ('pre-purchase inspections', 'inspection'),
      ('private plates', 'number_plates'),
      ('puncture repair', 'tyres'),
      ('radiator repairs', 'garage'),
      ('radiator repairs', 'mobile_mechanic'),
      ('recovery', 'recovery'),
      ('registration plates', 'number_plates'),
      ('remap', 'tuning'),
      ('remapping', 'tuning'),
      ('repairs', 'garage'),
      ('repairs', 'mobile_mechanic'),
      ('respray', 'bodywork'),
      ('restoration', 'restoration'),
      ('retrofitting', 'auto_electrician'),
      ('retrofitting', 'car_audio'),
      ('salvage', 'breakers'),
      ('scratch repair', 'smart_repair'),
      ('service', 'garage'),
      ('service', 'mobile_mechanic'),
      ('servicing', 'garage'),
      ('servicing', 'mobile_mechanic'),
      ('shock absorbers', 'garage'),
      ('shock absorbers', 'mobile_mechanic'),
      ('smart repair', 'smart_repair'),
      ('smart repair & dents', 'smart_repair'),
      ('software updates', 'auto_electrician'),
      ('spare parts', 'parts'),
      ('stage 1 remap', 'tuning'),
      ('stage 2 remap', 'tuning'),
      ('starter motor replacement', 'auto_electrician'),
      ('starter motor replacement', 'garage'),
      ('starter motor replacement', 'mobile_mechanic'),
      ('steering', 'alignment'),
      ('steering', 'garage'),
      ('steering repairs', 'alignment'),
      ('steering repairs', 'garage'),
      ('suspension', 'garage'),
      ('suspension', 'mobile_mechanic'),
      ('suspension repairs', 'garage'),
      ('suspension repairs', 'mobile_mechanic'),
      ('towing', 'recovery'),
      ('trackers', 'car_audio'),
      ('tracking', 'alignment'),
      ('transmission repairs', 'clutch_gearbox'),
      ('tuning', 'tuning'),
      ('tuning & remapping', 'tuning'),
      ('tyre fitting', 'tyres'),
      ('tyre repairs', 'tyres'),
      ('tyre replacement', 'tyres'),
      ('tyres', 'tyres'),
      ('used car sales', 'dealer'),
      ('used cars', 'dealer'),
      ('valeting', 'car_wash'),
      ('valeting', 'detailing'),
      ('van hire', 'car_hire'),
      ('vehicle coding', 'auto_electrician'),
      ('vehicle delivery', 'transport'),
      ('vehicle diagnostics', 'diagnostics'),
      ('vehicle electrics', 'auto_electrician'),
      ('vehicle finance', 'finance'),
      ('vehicle inspection', 'inspection'),
      ('vehicle programming', 'auto_electrician'),
      ('vehicle recovery', 'recovery'),
      ('vehicle servicing', 'garage'),
      ('vehicle servicing', 'mobile_mechanic'),
      ('vehicle software updates', 'auto_electrician'),
      ('vehicle storage', 'storage'),
      ('vehicle transport', 'transport'),
      ('vinyl wraps', 'wraps'),
      ('wheel alignment', 'alignment'),
      ('wheel tracking', 'alignment'),
      ('windscreen repair', 'windscreen'),
      ('windscreen replacement', 'windscreen'),
      ('windscreens & glass', 'windscreen'),
      ('wraps', 'wraps'),
      ('wraps & paint protection', 'wraps')
  ) AS catalog(name, category)
    ON lower(regexp_replace(btrim(service.name), '[[:space:]]+', ' ', 'g')) = catalog.name
$$;
REVOKE ALL ON FUNCTION public.business_service_categories(text[]) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.business_service_categories(text[]) TO anon, authenticated;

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
        + (CASE WHEN p_intent IS NOT NULL AND (s.category = ANY (p_intent) OR public.business_service_categories(s.services) && p_intent) THEN 3 ELSE 0 END)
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
      AND (p_categories IS NULL OR cardinality(p_categories) = 0 OR f.category = ANY (p_categories) OR public.business_service_categories(f.services) && p_categories)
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

