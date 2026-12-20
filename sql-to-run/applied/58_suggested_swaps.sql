-- Step 58: Suggested Swaps (private confirmed swap wants, two-way matcher, aggregate counts).
-- Copy of drizzle/migrations/0104_suggested_swaps.sql. Safe to re-run.

-- Suggested Swaps (first version). An owner checks what we read from their
-- "What would you swap for?" wording and confirms it. Only confirmed
-- preferences are used, and only while the advert's wording is unchanged.
-- A pair is suggested only when each car fits the other owner's confirmed
-- wants and no deal-breaker applies. Preferences stay private: nobody reads
-- this table directly, and suggest_swaps() only returns public advert
-- fields plus one factual line per side. Nothing is sent to anyone.
-- Aggregate counts (no member ids) show whether suggestions lead to offers.
-- Safe to run more than once. Rollback: 0104_suggested_swaps_down.sql.

CREATE TABLE IF NOT EXISTS public.listing_swap_prefs (
  listing_id uuid PRIMARY KEY REFERENCES public.listings(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  -- [{make, model|null, trim|null}], at most 10 each
  wants jsonb NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(wants) = 'array' AND jsonb_array_length(wants) <= 10),
  avoid jsonb NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(avoid) = 'array' AND jsonb_array_length(avoid) <= 10),
  avoid_fuels text[] NOT NULL DEFAULT '{}' CHECK (avoid_fuels <@ ARRAY['petrol','diesel','hybrid','electric']),
  need_fuels text[] NOT NULL DEFAULT '{}' CHECK (need_fuels <@ ARRAY['petrol','diesel','hybrid','electric']),
  need_gearbox text CHECK (need_gearbox IN ('manual','automatic')),
  prefer_gearbox text CHECK (prefer_gearbox IN ('manual','automatic')),
  max_mileage integer CHECK (max_mileage BETWEEN 1000 AND 400000),
  min_year integer CHECK (min_year BETWEEN 1950 AND 2100),
  cash text CHECK (cash IN ('none','can_add','want_cash','either')),
  -- The advert wording these were confirmed against. If the owner edits
  -- it, the preferences stop counting until they check them again.
  wording text,
  confirmed_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.listing_swap_prefs ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.listing_swap_prefs FROM anon, authenticated;

CREATE TABLE IF NOT EXISTS public.swap_suggestion_events (
  day date NOT NULL DEFAULT current_date,
  event text NOT NULL CHECK (event IN ('shown','view','offer_start','offer_sent')),
  count integer NOT NULL DEFAULT 0,
  PRIMARY KEY (day, event)
);
ALTER TABLE public.swap_suggestion_events ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.swap_suggestion_events FROM anon, authenticated;

-- Helpers -------------------------------------------------------------------

-- " golf gti " style text for whole-word matching.
CREATE OR REPLACE FUNCTION private.swap_words(value text)
RETURNS text LANGUAGE sql IMMUTABLE SET search_path = '' AS $$
  SELECT ' ' || btrim(regexp_replace(lower(coalesce(value, '')), '[^a-z0-9]+', ' ', 'g')) || ' '
$$;

CREATE OR REPLACE FUNCTION private.swap_make_key(value text)
RETURNS text LANGUAGE sql IMMUTABLE SET search_path = '' AS $$
  SELECT CASE k
    WHEN 'vw' THEN 'volkswagen' WHEN 'volkswagon' THEN 'volkswagen'
    WHEN 'mercedes' THEN 'mercedesbenz' WHEN 'merc' THEN 'mercedesbenz' WHEN 'benz' THEN 'mercedesbenz'
    WHEN 'alfa' THEN 'alfaromeo' WHEN 'ds' THEN 'dsautomobiles'
    ELSE k END
  FROM (SELECT nullif(regexp_replace(lower(coalesce(value, '')), '[^a-z0-9]+', '', 'g'), '') AS k) s
$$;

CREATE OR REPLACE FUNCTION private.swap_fuel(value text)
RETURNS text LANGUAGE sql IMMUTABLE SET search_path = '' AS $$
  SELECT CASE lower(coalesce(value, ''))
    WHEN 'petrol' THEN 'petrol' WHEN 'diesel' THEN 'diesel'
    WHEN 'hybrid' THEN 'hybrid' WHEN 'plug_in_hybrid' THEN 'hybrid'
    WHEN 'electric' THEN 'electric' ELSE NULL END
$$;

CREATE OR REPLACE FUNCTION private.swap_gearbox(value text)
RETURNS text LANGUAGE sql IMMUTABLE SET search_path = '' AS $$
  SELECT CASE lower(coalesce(value, ''))
    WHEN 'manual' THEN 'manual'
    WHEN 'automatic' THEN 'automatic' WHEN 'cvt' THEN 'automatic' WHEN 'dct' THEN 'automatic'
    ELSE NULL END
$$;

CREATE OR REPLACE FUNCTION private.swap_label(item jsonb)
RETURNS text LANGUAGE sql IMMUTABLE SET search_path = '' AS $$
  SELECT concat_ws(' ', nullif(item->>'make', ''), nullif(item->>'model', ''), nullif(item->>'trim', ''))
$$;

-- Does this car fit these confirmed preferences? NULL = no. Otherwise
-- {score: 1 make / 2 model / 3 trim, want, bonus}. Any deal-breaker, or a
-- hard limit we can't check because the advert doesn't say, is a no.
CREATE OR REPLACE FUNCTION private.swap_fit(
  car_make text, car_model text, car_title text, car_fuel text, car_gearbox text,
  car_mileage integer, car_year integer, p public.listing_swap_prefs
) RETURNS jsonb
LANGUAGE plpgsql STABLE SET search_path = '' AS $$
DECLARE
  mk text := private.swap_make_key(car_make);
  words text := private.swap_words(concat_ws(' ', car_model, car_title));
  fuel text := private.swap_fuel(car_fuel);
  gearbox text := private.swap_gearbox(car_gearbox);
  item jsonb;
  score integer;
  best jsonb;
  best_score integer := 0;
BEGIN
  IF mk IS NULL OR p.listing_id IS NULL THEN RETURN NULL; END IF;

  FOR item IN SELECT value FROM jsonb_array_elements(p.avoid) LOOP
    IF private.swap_make_key(item->>'make') = mk
       AND (nullif(item->>'model', '') IS NULL OR position(private.swap_words(item->>'model') IN words) > 0) THEN
      RETURN NULL;
    END IF;
  END LOOP;

  IF (cardinality(p.avoid_fuels) > 0 OR cardinality(p.need_fuels) > 0) AND fuel IS NULL THEN RETURN NULL; END IF;
  IF fuel = ANY (p.avoid_fuels) THEN RETURN NULL; END IF;
  IF cardinality(p.need_fuels) > 0 AND NOT fuel = ANY (p.need_fuels) THEN RETURN NULL; END IF;
  IF p.need_gearbox IS NOT NULL AND gearbox IS DISTINCT FROM p.need_gearbox THEN RETURN NULL; END IF;
  IF p.max_mileage IS NOT NULL AND (car_mileage IS NULL OR car_mileage > p.max_mileage) THEN RETURN NULL; END IF;
  IF p.min_year IS NOT NULL AND (car_year IS NULL OR car_year < p.min_year) THEN RETURN NULL; END IF;

  FOR item IN SELECT value FROM jsonb_array_elements(p.wants) LOOP
    IF private.swap_make_key(item->>'make') IS DISTINCT FROM mk THEN CONTINUE; END IF;
    IF nullif(item->>'model', '') IS NOT NULL AND position(private.swap_words(item->>'model') IN words) = 0 THEN CONTINUE; END IF;
    IF nullif(item->>'trim', '') IS NOT NULL AND position(private.swap_words(item->>'trim') IN words) = 0 THEN CONTINUE; END IF;
    score := 1 + (nullif(item->>'model', '') IS NOT NULL)::int + (nullif(item->>'trim', '') IS NOT NULL)::int;
    IF score > best_score THEN best_score := score; best := item; END IF;
  END LOOP;

  IF best IS NULL THEN RETURN NULL; END IF;
  RETURN jsonb_build_object(
    'score', best_score,
    'want', best,
    'bonus', (p.prefer_gearbox IS NOT NULL AND gearbox = p.prefer_gearbox)
  );
END;
$$;

-- Owner: save / read --------------------------------------------------------

CREATE OR REPLACE FUNCTION public.save_my_swap_prefs(p_listing uuid, p_prefs jsonb)
RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  me uuid := auth.uid();
  l public.listings;
  clean_wants jsonb;
  clean_avoid jsonb;
BEGIN
  IF me IS NULL OR p_prefs IS NULL OR jsonb_typeof(p_prefs) <> 'object' THEN RETURN false; END IF;
  SELECT * INTO l FROM public.listings WHERE id = p_listing AND user_id = me AND type = 'car';
  IF NOT FOUND THEN RETURN false; END IF;

  SELECT coalesce(jsonb_agg(jsonb_build_object(
      'make', left(btrim(e->>'make'), 40),
      'model', nullif(left(btrim(coalesce(e->>'model', '')), 60), ''),
      'trim', nullif(left(btrim(coalesce(e->>'trim', '')), 40), ''))), '[]'::jsonb)
    INTO clean_wants
    FROM (SELECT e FROM jsonb_array_elements(CASE WHEN jsonb_typeof(p_prefs->'wants') = 'array' THEN p_prefs->'wants' ELSE '[]' END) e
          WHERE jsonb_typeof(e) = 'object' AND private.swap_make_key(e->>'make') IS NOT NULL LIMIT 10) w;
  SELECT coalesce(jsonb_agg(jsonb_build_object(
      'make', left(btrim(e->>'make'), 40),
      'model', nullif(left(btrim(coalesce(e->>'model', '')), 60), ''))), '[]'::jsonb)
    INTO clean_avoid
    FROM (SELECT e FROM jsonb_array_elements(CASE WHEN jsonb_typeof(p_prefs->'avoid') = 'array' THEN p_prefs->'avoid' ELSE '[]' END) e
          WHERE jsonb_typeof(e) = 'object' AND private.swap_make_key(e->>'make') IS NOT NULL LIMIT 10) a;

  INSERT INTO public.listing_swap_prefs AS s (
    listing_id, user_id, wants, avoid, avoid_fuels, need_fuels, need_gearbox, prefer_gearbox,
    max_mileage, min_year, cash, wording, confirmed_at)
  VALUES (
    p_listing, me, clean_wants, clean_avoid,
    ARRAY(SELECT DISTINCT f FROM jsonb_array_elements_text(CASE WHEN jsonb_typeof(p_prefs->'avoid_fuels') = 'array' THEN p_prefs->'avoid_fuels' ELSE '[]' END) f
          WHERE f IN ('petrol','diesel','hybrid','electric')),
    ARRAY(SELECT DISTINCT f FROM jsonb_array_elements_text(CASE WHEN jsonb_typeof(p_prefs->'need_fuels') = 'array' THEN p_prefs->'need_fuels' ELSE '[]' END) f
          WHERE f IN ('petrol','diesel','hybrid','electric')),
    CASE WHEN p_prefs->>'need_gearbox' IN ('manual','automatic') THEN p_prefs->>'need_gearbox' END,
    CASE WHEN p_prefs->>'prefer_gearbox' IN ('manual','automatic') AND NOT (p_prefs->>'need_gearbox' IN ('manual','automatic')) IS TRUE
         THEN p_prefs->>'prefer_gearbox' END,
    CASE WHEN (p_prefs->>'max_mileage') ~ '^\d{4,6}$' AND (p_prefs->>'max_mileage')::int BETWEEN 1000 AND 400000 THEN (p_prefs->>'max_mileage')::int END,
    CASE WHEN (p_prefs->>'min_year') ~ '^\d{4}$' AND (p_prefs->>'min_year')::int BETWEEN 1950 AND 2100 THEN (p_prefs->>'min_year')::int END,
    CASE WHEN p_prefs->>'cash' IN ('none','can_add','want_cash','either') THEN p_prefs->>'cash' END,
    l.swap_wanted, now())
  ON CONFLICT (listing_id) DO UPDATE SET
    wants = excluded.wants, avoid = excluded.avoid, avoid_fuels = excluded.avoid_fuels,
    need_fuels = excluded.need_fuels, need_gearbox = excluded.need_gearbox,
    prefer_gearbox = excluded.prefer_gearbox, max_mileage = excluded.max_mileage,
    min_year = excluded.min_year, cash = excluded.cash, wording = excluded.wording,
    confirmed_at = now()
  WHERE s.user_id = me;
  RETURN true;
END;
$$;
REVOKE ALL ON FUNCTION public.save_my_swap_prefs(uuid, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.save_my_swap_prefs(uuid, jsonb) TO authenticated;

-- The owner's own confirmed preferences, plus whether the wording changed.
CREATE OR REPLACE FUNCTION public.get_my_swap_prefs(p_listing uuid)
RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT jsonb_build_object(
    'wants', s.wants, 'avoid', s.avoid, 'avoid_fuels', to_jsonb(s.avoid_fuels),
    'need_fuels', to_jsonb(s.need_fuels), 'need_gearbox', s.need_gearbox,
    'prefer_gearbox', s.prefer_gearbox, 'max_mileage', s.max_mileage,
    'min_year', s.min_year, 'cash', s.cash, 'confirmed_at', s.confirmed_at,
    'wording_changed', s.wording IS DISTINCT FROM l.swap_wanted)
  FROM public.listing_swap_prefs s
  JOIN public.listings l ON l.id = s.listing_id
  WHERE s.listing_id = p_listing AND s.user_id = auth.uid() AND l.user_id = auth.uid()
$$;
REVOKE ALL ON FUNCTION public.get_my_swap_prefs(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_my_swap_prefs(uuid) TO authenticated;

-- Suggestions ---------------------------------------------------------------

-- Up to 3 possible swaps for the caller's own live swap advert. Both sides
-- must have confirmed preferences for their current wording, both cars
-- must fit the other owner's wants, and blocks, test adverts, open deals
-- and explicit cash conflicts rule a pair out. One advert per owner.
CREATE OR REPLACE FUNCTION public.suggest_swaps(p_listing uuid)
RETURNS TABLE (
  listing_id uuid, title text, photo text, year integer, mileage integer,
  price integer, you_want text, they_want text, cash_note text,
  miles_band integer, score numeric
)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
#variable_conflict use_column
DECLARE
  me uuid := auth.uid();
  mine public.listings;
  my_prefs public.listing_swap_prefs;
  test_title constant text := '\mQA\M|TEST ONLY|DO NOT APPROVE';
BEGIN
  IF me IS NULL THEN RETURN; END IF;
  SELECT * INTO mine FROM public.listings
   WHERE listings.id = p_listing AND listings.user_id = me AND listings.status = 'active'
     AND listings.type = 'car' AND listings.open_to_swaps AND listings.title !~* test_title;
  IF NOT FOUND THEN RETURN; END IF;
  SELECT * INTO my_prefs FROM public.listing_swap_prefs
   WHERE listing_swap_prefs.listing_id = mine.id AND listing_swap_prefs.wording IS NOT DISTINCT FROM mine.swap_wanted;
  IF NOT FOUND OR jsonb_array_length(my_prefs.wants) = 0 THEN RETURN; END IF;

  RETURN QUERY
  WITH pool AS (
    SELECT c, cp,
      private.swap_fit(c.make, c.model, c.title, c.fuel_type, c.transmission, c.mileage, c.year, my_prefs) AS ab,
      private.swap_fit(mine.make, mine.model, mine.title, mine.fuel_type, mine.transmission, mine.mileage, mine.year, cp) AS ba
    FROM public.listings c
    JOIN public.listing_swap_prefs cp ON cp.listing_id = c.id AND cp.wording IS NOT DISTINCT FROM c.swap_wanted
    WHERE c.status = 'active' AND c.type = 'car' AND c.open_to_swaps
      AND c.user_id <> me AND cp.user_id = c.user_id
      AND c.title !~* test_title
      AND NOT private.users_are_blocked(me, c.user_id)
      AND NOT EXISTS (
        SELECT 1 FROM public.swap_deals d
         WHERE d.status IN ('pending','countered','accepted','agreed')
           AND ((d.listing_id = c.id AND d.proposer_id = me) OR (d.listing_id = mine.id AND d.proposer_id = c.user_id)))
  ), fits AS (
    SELECT p.*,
      (p.ab->>'score')::numeric + (p.ba->>'score')::numeric
        + CASE WHEN (p.ab->>'bonus')::boolean THEN 0.5 ELSE 0 END
        + CASE WHEN (p.ba->>'bonus')::boolean THEN 0.5 ELSE 0 END AS total,
      CASE WHEN (p.c).location_lat IS NOT NULL AND (p.c).location_lng IS NOT NULL
             AND mine.location_lat IS NOT NULL AND mine.location_lng IS NOT NULL
        THEN 3959 * 2 * asin(sqrt(
          power(sin(radians(((p.c).location_lat - mine.location_lat) / 2)), 2)
          + cos(radians(mine.location_lat)) * cos(radians((p.c).location_lat))
          * power(sin(radians(((p.c).location_lng - mine.location_lng) / 2)), 2)))
      END AS miles
    FROM pool p
    WHERE p.ab IS NOT NULL AND p.ba IS NOT NULL
      -- Explicit cash conflicts: someone wants cash and the other won't pay.
      AND NOT coalesce(my_prefs.cash = 'want_cash' AND (p.cp).cash IN ('want_cash','none'), false)
      AND NOT coalesce((p.cp).cash = 'want_cash' AND my_prefs.cash IN ('want_cash','none'), false)
  ), ranked AS (
    SELECT DISTINCT ON ((f.c).user_id) f.*
    FROM fits f
    ORDER BY (f.c).user_id, f.total DESC, f.miles ASC NULLS LAST, (f.c).mileage ASC NULLS LAST,
             (f.c).year DESC NULLS LAST, (f.c).created_at DESC, (f.c).id
  )
  SELECT (r.c).id, (r.c).title, (r.c).photos[1], (r.c).year, (r.c).mileage, round((r.c).price)::int,
    private.swap_label(r.ab->'want'),
    private.swap_label(r.ba->'want'),
    CASE WHEN (r.c).price IS NOT NULL AND mine.price IS NOT NULL
              AND abs((r.c).price - mine.price) >= greatest(250, 0.05 * greatest((r.c).price, mine.price))
      THEN 'Guide prices differ by about £' || to_char(round(abs((r.c).price - mine.price) / 250.0) * 250, 'FM999,999,999') || ': cash to discuss'
    END,
    CASE WHEN r.miles IS NULL THEN NULL WHEN r.miles < 5 THEN 0 ELSE (round(r.miles / 5) * 5)::int END,
    r.total
  FROM ranked r
  ORDER BY r.total DESC, r.miles ASC NULLS LAST, (r.c).mileage ASC NULLS LAST,
           (r.c).year DESC NULLS LAST, (r.c).created_at DESC, (r.c).id
  LIMIT 3;
END;
$$;
REVOKE ALL ON FUNCTION public.suggest_swaps(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.suggest_swaps(uuid) TO authenticated;

-- Counts only: how often suggestions are shown, opened and lead to offers.
CREATE OR REPLACE FUNCTION public.note_swap_suggestion(p_event text)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF auth.uid() IS NULL OR p_event NOT IN ('shown','view','offer_start','offer_sent') THEN RETURN; END IF;
  INSERT INTO public.swap_suggestion_events AS e (day, event, count) VALUES (current_date, p_event, 1)
  ON CONFLICT (day, event) DO UPDATE SET count = e.count + 1;
END;
$$;
REVOKE ALL ON FUNCTION public.note_swap_suggestion(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.note_swap_suggestion(text) TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_swap_suggestion_stats(p_days integer DEFAULT 30)
RETURNS TABLE (event text, total bigint)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF NOT private.is_revmate_admin(auth.uid()) THEN
    RAISE EXCEPTION 'Admins only' USING ERRCODE = 'insufficient_privilege';
  END IF;
  RETURN QUERY
    SELECT e.event, sum(e.count)::bigint FROM public.swap_suggestion_events e
     WHERE e.day >= current_date - greatest(1, least(coalesce(p_days, 30), 365))
     GROUP BY e.event;
END;
$$;
REVOKE ALL ON FUNCTION public.admin_swap_suggestion_stats(integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_swap_suggestion_stats(integer) TO authenticated;
