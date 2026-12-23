-- Step 63: Growth batch (Find of the day, say-hi list, reply reminders, Car CV, owner counts).
-- Copy of drizzle/migrations/0109_growth_batch.sql. Safe to re-run.

-- Growth batch (0109): five small, additive pieces. Safe to re-run.
--   1. Find of the day: admins pick one live advert a day; everyone reads it.
--   2. Say hi to new people: admins see first posts with no comments yet and
--      first adverts from the last 3 days, so someone can answer quickly.
--   3. Waiting-for-reply nudge: when a member's message has gone unread for
--      12h+, the other person gets one reminder for that chat, ever. Only
--      between 8am and 10pm UK time, max 3 per call, never across a block.
--   4. Car CV on adverts: "Known issues" and "Recent work", owner-set.
--   5. Owner counts: how many members own a make/model right now (number only).
-- Rollback: 0109_growth_batch_down.sql.

BEGIN;

-- 1. Find of the day ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.daily_finds (
  day date PRIMARY KEY,
  listing_id uuid NOT NULL REFERENCES public.listings(id) ON DELETE CASCADE,
  note text CHECK (note IS NULL OR char_length(note) <= 140),
  picked_by uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.daily_finds ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.daily_finds FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.daily_finds TO service_role;

-- Today's find (or yesterday's if none yet), only while the advert is live.
-- The app then loads the advert through the normal access rules.
CREATE OR REPLACE FUNCTION public.daily_find()
RETURNS TABLE (listing_id uuid, note text, day date)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT f.listing_id, f.note, f.day
  FROM public.daily_finds f
  JOIN public.listings l ON l.id = f.listing_id
  WHERE f.day >= (now() AT TIME ZONE 'Europe/London')::date - 1
    AND f.day <= (now() AT TIME ZONE 'Europe/London')::date
    AND l.status = 'active'
  ORDER BY f.day DESC
  LIMIT 1;
$$;
REVOKE ALL ON FUNCTION public.daily_find() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.daily_find() TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.admin_set_daily_find(p_listing uuid, p_note text DEFAULT NULL)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  today date := (now() AT TIME ZONE 'Europe/London')::date;
BEGIN
  IF NOT private.is_revmate_admin(auth.uid()) THEN
    RAISE EXCEPTION 'Admins only' USING ERRCODE = 'insufficient_privilege';
  END IF;
  IF p_listing IS NULL THEN
    DELETE FROM public.daily_finds WHERE day = today;
    RETURN;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.listings WHERE id = p_listing AND status = 'active') THEN
    RAISE EXCEPTION 'Only a live advert can be the find of the day';
  END IF;
  INSERT INTO public.daily_finds (day, listing_id, note, picked_by)
  VALUES (today, p_listing, nullif(left(btrim(coalesce(p_note, '')), 140), ''), auth.uid())
  ON CONFLICT (day) DO UPDATE
    SET listing_id = excluded.listing_id, note = excluded.note,
        picked_by = excluded.picked_by, created_at = now();
END;
$$;
REVOKE ALL ON FUNCTION public.admin_set_daily_find(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_set_daily_find(uuid, text) TO authenticated;

-- 2. Say hi to new people ----------------------------------------------------
CREATE OR REPLACE FUNCTION public.admin_waiting_first_posts()
RETURNS TABLE (kind text, id uuid, created_at timestamptz, snippet text)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
  IF NOT private.is_revmate_admin(auth.uid()) THEN
    RAISE EXCEPTION 'Admins only' USING ERRCODE = 'insufficient_privilege';
  END IF;
  RETURN QUERY
  (SELECT 'post'::text, p.id, p.created_at, left(p.body, 120)
   FROM public.posts p
   WHERE p.created_at > now() - interval '3 days'
     AND p.comments_count = 0
     AND p.group_id IS NULL
     AND p.audience = 'public'
     AND NOT EXISTS (
       SELECT 1 FROM public.posts o
       WHERE o.user_id = p.user_id AND o.created_at < p.created_at)
   ORDER BY p.created_at DESC
   LIMIT 20)
  UNION ALL
  (SELECT 'advert'::text, l.id, l.created_at, left(l.title, 120)
   FROM public.listings l
   WHERE l.created_at > now() - interval '3 days'
     AND l.status = 'active'
     AND l.title !~* '(\mQA\M|TEST ONLY|DO NOT APPROVE)'
     AND NOT EXISTS (
       SELECT 1 FROM public.listings o
       WHERE o.user_id = l.user_id AND o.created_at < l.created_at)
   ORDER BY l.created_at DESC
   LIMIT 20);
END;
$$;
REVOKE ALL ON FUNCTION public.admin_waiting_first_posts() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_waiting_first_posts() TO authenticated;

-- 3. Waiting-for-reply nudge -------------------------------------------------
CREATE TABLE IF NOT EXISTS private.message_nudges (
  conversation_id uuid PRIMARY KEY REFERENCES public.conversations(id) ON DELETE CASCADE,
  nudged_at timestamptz NOT NULL DEFAULT now()
);
REVOKE ALL ON private.message_nudges FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.nudge_my_waiting_chats()
RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  me uuid := auth.uid();
  hr int := extract(hour FROM now() AT TIME ZONE 'Europe/London');
  item record;
  sent integer := 0;
BEGIN
  IF me IS NULL OR hr < 8 OR hr >= 22 THEN RETURN 0; END IF;
  FOR item IN
    SELECT c.id AS conversation_id,
           CASE WHEN c.user_a = me THEN c.user_b ELSE c.user_a END AS other
    FROM public.conversations c
    JOIN LATERAL (
      SELECT m.sender_id, m.created_at, m.read_at
      FROM public.messages m
      WHERE m.conversation_id = c.id
      ORDER BY m.created_at DESC
      LIMIT 1
    ) lm ON true
    WHERE (c.user_a = me OR c.user_b = me)
      AND lm.sender_id = me
      AND lm.read_at IS NULL
      AND lm.created_at < now() - interval '12 hours'
      AND lm.created_at > now() - interval '3 days'
      AND NOT EXISTS (SELECT 1 FROM private.message_nudges n WHERE n.conversation_id = c.id)
    LIMIT 3
  LOOP
    INSERT INTO private.message_nudges (conversation_id) VALUES (item.conversation_id)
    ON CONFLICT DO NOTHING;
    CONTINUE WHEN private.users_are_blocked(me, item.other)
      OR NOT private.is_active_account(item.other);
    INSERT INTO public.notifications (user_id, actor_id, kind, message, action_url)
    VALUES (item.other, me, 'app_update',
      'Someone is waiting for your reply. Even a quick "no thanks" helps.', '/messages');
    sent := sent + 1;
  END LOOP;
  RETURN sent;
END;
$$;
REVOKE ALL ON FUNCTION public.nudge_my_waiting_chats() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.nudge_my_waiting_chats() TO authenticated;

-- 4. Car CV on adverts -------------------------------------------------------
ALTER TABLE public.listings
  ADD COLUMN IF NOT EXISTS known_issues text CHECK (known_issues IS NULL OR char_length(known_issues) <= 600),
  ADD COLUMN IF NOT EXISTS recent_work text CHECK (recent_work IS NULL OR char_length(recent_work) <= 600);

CREATE OR REPLACE FUNCTION public.set_listing_cv(p_listing uuid, p_known_issues text, p_recent_work text)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
  UPDATE public.listings
  SET known_issues = nullif(left(btrim(coalesce(p_known_issues, '')), 600), ''),
      recent_work = nullif(left(btrim(coalesce(p_recent_work, '')), 600), '')
  WHERE id = p_listing AND user_id = auth.uid();
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Only the seller can edit this advert';
  END IF;
END;
$$;
REVOKE ALL ON FUNCTION public.set_listing_cv(uuid, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.set_listing_cv(uuid, text, text) TO authenticated;

-- 5. Owner counts ------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.model_owner_count(p_make text, p_model text)
RETURNS integer
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT count(DISTINCT g.user_id)::int
  FROM public.garage_cars g
  WHERE lower(btrim(g.make)) = lower(btrim(p_make))
    AND lower(btrim(g.model)) = lower(btrim(p_model))
    AND g.ownership_status = 'current'
    AND private.is_active_account(g.user_id);
$$;
REVOKE ALL ON FUNCTION public.model_owner_count(text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.model_owner_count(text, text) TO anon, authenticated;

COMMIT;
