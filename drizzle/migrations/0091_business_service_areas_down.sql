-- Rollback for 0091_business_service_areas.sql. Restores the 0080 revision functions and removes
-- the service-area columns, triggers and search. The directory falls back to search_businesses (0082).

DROP FUNCTION IF EXISTS public.business_service_areas_ready();
DROP FUNCTION IF EXISTS public.search_businesses_v2(text, text[], text, boolean, numeric, boolean, boolean, text, integer, integer, text[]);
DROP TRIGGER IF EXISTS guard_business_coverage_edit ON public.businesses;
DROP FUNCTION IF EXISTS private.guard_business_coverage_edit();
DROP TRIGGER IF EXISTS check_business_areas ON public.businesses;
DROP FUNCTION IF EXISTS private.check_business_areas();
DROP FUNCTION IF EXISTS private.clean_area_list(text[], text);

CREATE OR REPLACE FUNCTION public.submit_business_revision(p_id uuid, p_fields jsonb) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  me uuid := (SELECT auth.uid());
  b public.businesses%ROWTYPE;
  allowed text[] := ARRAY['name', 'category', 'description', 'logo_url', 'website', 'address', 'phone', 'email', 'services'];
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
  UPDATE public.business_revisions SET status = 'withdrawn', reviewed_at = now() WHERE business_id = p_id AND status = 'pending';
  INSERT INTO public.business_revisions (business_id, proposed, submitted_by) VALUES (p_id, cleaned, me) RETURNING id INTO new_id;
  PERFORM private.log_business_event(p_id, 'revision', 'approved', 'changes submitted', NULL);
  RETURN new_id;
END; $$;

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
      services = CASE WHEN p ? 'services' THEN ARRAY(SELECT jsonb_array_elements_text(p -> 'services')) ELSE services END
    WHERE id = r.business_id;
  END IF;
  UPDATE public.business_revisions SET status = p_decision, reason = p_reason, reviewed_by = me, reviewed_at = now() WHERE id = p_revision;
  PERFORM private.log_business_event(r.business_id, 'revision', 'changes submitted', p_decision, p_reason);
END; $$;

ALTER TABLE public.businesses DROP CONSTRAINT IF EXISTS businesses_service_links_check;
ALTER TABLE public.businesses DROP CONSTRAINT IF EXISTS businesses_service_mode_check;
ALTER TABLE public.businesses
  DROP COLUMN IF EXISTS coverage_url,
  DROP COLUMN IF EXISTS booking_url,
  DROP COLUMN IF EXISTS excluded_areas,
  DROP COLUMN IF EXISTS service_mode;
