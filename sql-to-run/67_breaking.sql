-- Step 67: Breaking cars: one advert for the car, its parts listed under it, sold tracker.
-- Copy of drizzle/migrations/0113_breaking.sql. Safe to re-run.

-- Breaking cars (0113): one advert for the car being broken, with its parts
-- listed underneath. The seller ticks parts off as Reserved / Sold.
--   listings.breaking  true = the car is being broken for parts
--   breaker_parts      the parts: name, details, price, status (available/reserved/sold)
-- Anyone who can see the advert can see its parts; only the advert's owner can
-- add, change or remove them. Max 150 parts per advert. Breaker yards post
-- the same way, as their business: an advert can only name a business its
-- poster owns (otherwise the business is dropped). Safe to re-run.
-- Rollback: 0113_breaking_down.sql.

BEGIN;

ALTER TABLE public.listings ADD COLUMN IF NOT EXISTS breaking boolean NOT NULL DEFAULT false;
CREATE INDEX IF NOT EXISTS listings_breaking_idx ON public.listings (created_at DESC) WHERE breaking AND status = 'active';

CREATE TABLE IF NOT EXISTS public.breaker_parts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id uuid NOT NULL REFERENCES public.listings(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 80),
  details text CHECK (details IS NULL OR char_length(details) <= 500),
  price numeric(10,2) CHECK (price IS NULL OR (price >= 0 AND price <= 1000000)),
  status text NOT NULL DEFAULT 'available' CHECK (status IN ('available','reserved','sold')),
  sort integer NOT NULL DEFAULT 0,
  sold_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS breaker_parts_listing_idx ON public.breaker_parts (listing_id, sort);

ALTER TABLE public.breaker_parts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.breaker_parts FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.breaker_parts TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.breaker_parts TO authenticated;
GRANT ALL ON public.breaker_parts TO service_role;

-- Visible when the advert is visible to this person (the listings rules decide).
DROP POLICY IF EXISTS breaker_parts_read ON public.breaker_parts;
CREATE POLICY breaker_parts_read ON public.breaker_parts FOR SELECT TO anon, authenticated
  USING (EXISTS (SELECT 1 FROM public.listings l WHERE l.id = listing_id));

DROP POLICY IF EXISTS breaker_parts_owner_insert ON public.breaker_parts;
CREATE POLICY breaker_parts_owner_insert ON public.breaker_parts FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM public.listings l
    WHERE l.id = listing_id AND l.user_id = (SELECT auth.uid())));

DROP POLICY IF EXISTS breaker_parts_owner_update ON public.breaker_parts;
CREATE POLICY breaker_parts_owner_update ON public.breaker_parts FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.listings l
    WHERE l.id = listing_id AND l.user_id = (SELECT auth.uid())))
  WITH CHECK (EXISTS (SELECT 1 FROM public.listings l
    WHERE l.id = listing_id AND l.user_id = (SELECT auth.uid())));

DROP POLICY IF EXISTS breaker_parts_owner_delete ON public.breaker_parts;
CREATE POLICY breaker_parts_owner_delete ON public.breaker_parts FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.listings l
    WHERE l.id = listing_id AND l.user_id = (SELECT auth.uid())));

-- Tidy names, stamp when sold, keep the advert from moving, cap at 150 parts.
CREATE OR REPLACE FUNCTION private.guard_breaker_part()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
  NEW.name := btrim(NEW.name);
  IF TG_OP = 'INSERT' THEN
    IF (SELECT count(*) FROM public.breaker_parts WHERE listing_id = NEW.listing_id) >= 150 THEN
      RAISE EXCEPTION 'An advert can list up to 150 parts';
    END IF;
  ELSE
    NEW.listing_id := OLD.listing_id;
    NEW.created_at := OLD.created_at;
  END IF;
  IF NEW.status = 'sold' AND (TG_OP = 'INSERT' OR OLD.status <> 'sold') THEN
    NEW.sold_at := now();
  ELSIF NEW.status <> 'sold' THEN
    NEW.sold_at := NULL;
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION private.guard_breaker_part() FROM PUBLIC;

DROP TRIGGER IF EXISTS breaker_parts_guard ON public.breaker_parts;
CREATE TRIGGER breaker_parts_guard BEFORE INSERT OR UPDATE ON public.breaker_parts
  FOR EACH ROW EXECUTE FUNCTION private.guard_breaker_part();

-- An advert can only show a business its poster owns.
CREATE OR REPLACE FUNCTION private.guard_listing_business()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
  IF NEW.business_id IS NOT NULL
     AND (TG_OP = 'INSERT' OR NEW.business_id IS DISTINCT FROM OLD.business_id)
     AND NOT EXISTS (SELECT 1 FROM public.businesses b
                     WHERE b.id = NEW.business_id AND b.owner_user_id = NEW.user_id) THEN
    NEW.business_id := CASE WHEN TG_OP = 'UPDATE' THEN OLD.business_id END;
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION private.guard_listing_business() FROM PUBLIC;
DROP TRIGGER IF EXISTS listings_business_guard ON public.listings;
CREATE TRIGGER listings_business_guard BEFORE INSERT OR UPDATE OF business_id ON public.listings
  FOR EACH ROW EXECUTE FUNCTION private.guard_listing_business();

COMMIT;
