-- Step 57: why adverts come down (one-tap reasons, admin counts, relist reminder).
-- Copy of drizzle/migrations/0103_advert_end_reasons.sql. Safe to re-run.

-- Why adverts come down. When an owner ends an advert they tap one reason
-- (sold, swapped, keeping it, taking a break, not enough interest,
-- time-wasters, something else). It's kept privately: owners write their own
-- through record_listing_end(), only admins can read the counts, and nobody
-- else ever sees it. "Taking a break" also schedules a single relist reminder
-- 7 days later, sent when the owner next opens the app.
-- Safe to run more than once. Rollback: 0103_advert_end_reasons_down.sql.

CREATE TABLE IF NOT EXISTS public.listing_end_reasons (
  listing_id uuid PRIMARY KEY REFERENCES public.listings(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  reason text NOT NULL CHECK (reason IN (
    'sold_revmate', 'sold_elsewhere', 'swapped', 'keeping', 'break',
    'no_interest', 'time_wasters', 'other'
  )),
  note text CHECK (note IS NULL OR char_length(note) <= 300),
  remind_at timestamptz,
  reminded_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- No direct access at all: only the functions below read or write it.
ALTER TABLE public.listing_end_reasons ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.listing_end_reasons FROM anon, authenticated;

CREATE INDEX IF NOT EXISTS listing_end_reasons_due_idx
  ON public.listing_end_reasons (user_id, remind_at)
  WHERE remind_at IS NOT NULL AND reminded_at IS NULL;
CREATE INDEX IF NOT EXISTS listing_end_reasons_created_idx
  ON public.listing_end_reasons (created_at);

-- The owner saves why their own advert ended (only once it has ended).
CREATE OR REPLACE FUNCTION public.record_listing_end(
  p_listing uuid,
  p_reason text,
  p_note text DEFAULT NULL
) RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  me uuid := auth.uid();
  clean_note text := nullif(btrim(left(coalesce(p_note, ''), 300)), '');
BEGIN
  IF me IS NULL THEN RETURN false; END IF;
  IF p_reason IS NULL OR p_reason NOT IN (
    'sold_revmate', 'sold_elsewhere', 'swapped', 'keeping', 'break',
    'no_interest', 'time_wasters', 'other'
  ) THEN
    RAISE EXCEPTION 'Unknown reason' USING ERRCODE = 'invalid_parameter_value';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.listings l
    WHERE l.id = p_listing AND l.user_id = me AND l.status <> 'active'
  ) THEN
    RETURN false;
  END IF;

  INSERT INTO public.listing_end_reasons AS r (listing_id, user_id, reason, note, remind_at)
  VALUES (p_listing, me, p_reason, clean_note,
    CASE WHEN p_reason = 'break' THEN now() + interval '7 days' END)
  ON CONFLICT (listing_id) DO UPDATE
    SET reason = excluded.reason,
        note = excluded.note,
        remind_at = excluded.remind_at,
        reminded_at = NULL,
        created_at = now()
    WHERE r.user_id = me;
  RETURN true;
END;
$$;
REVOKE ALL ON FUNCTION public.record_listing_end(uuid, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.record_listing_end(uuid, text, text) TO authenticated;

-- "Taking a break" reminders that are due for the signed-in member. Each is
-- sent once, and skipped if the car is already back on sale or has gone.
CREATE OR REPLACE FUNCTION public.send_my_relist_reminders()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  me uuid := auth.uid();
  item record;
  sent integer := 0;
BEGIN
  IF me IS NULL THEN RETURN 0; END IF;
  FOR item IN
    SELECT r.listing_id, l.title, l.garage_car_id
    FROM public.listing_end_reasons r
    JOIN public.listings l ON l.id = r.listing_id
    WHERE r.user_id = me
      AND r.remind_at IS NOT NULL
      AND r.remind_at <= now()
      AND r.reminded_at IS NULL
    LIMIT 5
  LOOP
    UPDATE public.listing_end_reasons SET reminded_at = now() WHERE listing_id = item.listing_id;
    -- Already back on sale, or the car has since been sold or removed: no nudge.
    CONTINUE WHEN EXISTS (
      SELECT 1 FROM public.listings x
      WHERE x.user_id = me AND x.status = 'active'
        AND (x.id = item.listing_id OR (item.garage_car_id IS NOT NULL AND x.garage_car_id = item.garage_car_id))
    );
    CONTINUE WHEN item.garage_car_id IS NOT NULL AND NOT EXISTS (
      SELECT 1 FROM public.garage_cars g
      WHERE g.id = item.garage_car_id AND g.user_id = me AND g.ownership_status <> 'previous'
    );
    INSERT INTO public.notifications (user_id, actor_id, kind, message, action_url)
    VALUES (me, me, 'app_update',
      'Ready to put your ' || left(coalesce(nullif(btrim(item.title), ''), 'car'), 60)
        || ' back up? Relist it in a minute.',
      CASE WHEN item.garage_car_id IS NOT NULL
        THEN '/sell?garageCarId=' || item.garage_car_id::text
        ELSE '/sell' END);
    sent := sent + 1;
  END LOOP;
  RETURN sent;
END;
$$;
REVOKE ALL ON FUNCTION public.send_my_relist_reminders() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.send_my_relist_reminders() TO authenticated;

-- Admin → Marketing: how many adverts ended for each reason, plus the latest
-- "something else" notes. Counts and notes only, never who wrote them.
CREATE OR REPLACE FUNCTION public.admin_listing_end_reasons(p_days int DEFAULT 30)
RETURNS TABLE (reason text, adverts bigint, notes text[])
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NOT private.is_revmate_admin(auth.uid()) THEN
    RAISE EXCEPTION 'Admins only' USING ERRCODE = 'insufficient_privilege';
  END IF;
  RETURN QUERY
  SELECT r.reason,
    count(*)::bigint,
    (array_agg(r.note ORDER BY r.created_at DESC) FILTER (WHERE r.note IS NOT NULL))[1:5]
  FROM public.listing_end_reasons r
  WHERE r.created_at > now() - make_interval(days => greatest(1, least(p_days, 365)))
  GROUP BY r.reason
  ORDER BY 2 DESC;
END;
$$;
REVOKE ALL ON FUNCTION public.admin_listing_end_reasons(int) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_listing_end_reasons(int) TO authenticated;
