-- 53. Security hardening (2026-12-18). Safe to re-run. Nothing is deleted.
--
--  1. Banned or removed admins lose admin access everywhere public.is_admin() is used.
--  2. Seller complaints can only be filed as "open"; only admins change the status.
--  3. Meet reminders: a member can only trigger reminders for meets they run or attend.
--  4. Challenge winners: an admin can't pick their own post.
--  5. Marketplace: the buyer of a sale can only be set through set_listing_buyer().
--  6. Phone notifications: each push is authorised by a single-use code the database
--     makes for that notification, so nobody else can ask send-push to buzz a phone.

-- 1 ------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_admin(check_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  SELECT check_user_id IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.profiles
    WHERE user_id = check_user_id AND role = 'admin' AND account_status = 'active'
  );
$function$;

-- 2 ------------------------------------------------------------------------
DROP POLICY IF EXISTS "Users can report sellers" ON public.seller_reports;
CREATE POLICY "Users can report sellers" ON public.seller_reports
  FOR INSERT TO authenticated
  WITH CHECK (
    (SELECT auth.uid()) = reporter_id
    AND reporter_id <> seller_id
    AND status = 'open'
  );

-- 3 ------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.send_due_meet_reminders()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  me uuid := (SELECT auth.uid());
  due record;
  sent integer := 0;
BEGIN
  PERFORM set_config('revmate.meet_counter_update', 'on', true);
  FOR due IN
    UPDATE public.car_meets m
    SET reminder_sent_at = now()
    WHERE m.reminder_sent_at IS NULL
      AND m.cancelled_at IS NULL
      AND m.starts_at > now()
      AND m.starts_at <= now() + interval '24 hours'
      -- A member only nudges meets they organise or attend; the server (no
      -- signed-in member) can send every due reminder.
      AND (
        me IS NULL
        OR m.organizer_id = me
        OR EXISTS (
          SELECT 1 FROM public.meet_attendees mine
          WHERE mine.meet_id = m.id AND mine.user_id = me
        )
      )
    RETURNING m.id, m.title, m.organizer_id
  LOOP
    INSERT INTO public.notifications(user_id, actor_id, kind, message, action_url)
    SELECT a.user_id, due.organizer_id, 'meet_reminder',
      left(due.title || ' is coming up soon', 500), '/meets/' || due.id::text
    FROM public.meet_attendees a
    WHERE a.meet_id = due.id
      AND private.is_active_account(a.user_id);
    sent := sent + 1;
  END LOOP;
  PERFORM set_config('revmate.meet_counter_update', 'off', true);
  RETURN sent;
END;
$function$;
REVOKE EXECUTE ON FUNCTION public.send_due_meet_reminders() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.send_due_meet_reminders() TO authenticated, service_role;

-- 4 ------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION private.guard_challenge_winner()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  me uuid := (SELECT auth.uid());
BEGIN
  IF me IS NULL OR NEW.winner_post_id IS NULL THEN RETURN NEW; END IF;
  IF TG_OP = 'UPDATE' AND NEW.winner_post_id IS NOT DISTINCT FROM OLD.winner_post_id THEN
    RETURN NEW;
  END IF;
  IF EXISTS (SELECT 1 FROM public.posts p WHERE p.id = NEW.winner_post_id AND p.user_id = me) THEN
    RAISE EXCEPTION 'You can''t pick your own post as the winner. Ask another admin to choose it.';
  END IF;
  RETURN NEW;
END;
$function$;
REVOKE EXECUTE ON FUNCTION private.guard_challenge_winner() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS guard_challenge_winner ON public.challenges;
CREATE TRIGGER guard_challenge_winner
  BEFORE INSERT OR UPDATE OF winner_post_id ON public.challenges
  FOR EACH ROW EXECUTE FUNCTION private.guard_challenge_winner();

-- 5 ------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION private.guard_listing_insert()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
BEGIN
  NEW.views_count := 0;
  NEW.saves_count := 0;
  NEW.previous_price := NULL;
  NEW.price_changed_at := NULL;
  -- The buyer is only ever chosen later, through set_listing_buyer().
  NEW.buyer_id := NULL;
  IF NOT private.is_revmate_admin((SELECT auth.uid())) THEN
    NEW.featured_until := NULL;
  END IF;
  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION private.guard_listing_update()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
BEGIN
  IF current_setting('revmate.counter_update', true) = 'on' THEN
    RETURN NEW;
  END IF;
  NEW.views_count := OLD.views_count;
  NEW.saves_count := OLD.saves_count;
  NEW.previous_price := OLD.previous_price;
  NEW.price_changed_at := OLD.price_changed_at;
  -- The buyer is only set through set_listing_buyer(), which checks they
  -- messaged the seller. A direct edit may clear it but never choose one.
  IF NEW.buyer_id IS NOT NULL AND NEW.buyer_id IS DISTINCT FROM OLD.buyer_id THEN
    NEW.buyer_id := OLD.buyer_id;
  END IF;
  IF NEW.featured_until IS DISTINCT FROM OLD.featured_until
    AND NOT private.is_revmate_admin((SELECT auth.uid())) THEN
    NEW.featured_until := OLD.featured_until;
  END IF;
  -- A price cut is remembered so buyers see "was £X" and watchers get told.
  IF NEW.price IS NOT NULL AND OLD.price IS NOT NULL AND NEW.price < OLD.price THEN
    NEW.previous_price := OLD.price;
    NEW.price_changed_at := now();
  ELSIF NEW.price IS DISTINCT FROM OLD.price THEN
    -- Price went up (or was removed): drop the old "was" price.
    NEW.previous_price := NULL;
    NEW.price_changed_at := now();
  END IF;
  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.set_listing_buyer(target_listing uuid, target_buyer uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  me uuid := (SELECT auth.uid());
  v_listing public.listings;
BEGIN
  SELECT * INTO v_listing FROM public.listings WHERE id = target_listing;
  IF NOT FOUND OR v_listing.user_id IS DISTINCT FROM me THEN RAISE EXCEPTION 'Listing not found.'; END IF;
  IF v_listing.status <> 'sold_revmate' THEN
    RAISE EXCEPTION 'Mark it as sold through RevMate first.';
  END IF;
  IF v_listing.buyer_id IS NOT NULL THEN RAISE EXCEPTION 'You''ve already chosen the buyer.'; END IF;
  IF target_buyer IS NOT DISTINCT FROM me OR NOT private.is_active_account(target_buyer) THEN
    RAISE EXCEPTION 'Pick someone who messaged you about it.';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.listing_buyer_candidates(target_listing) b WHERE b.user_id = target_buyer) THEN
    RAISE EXCEPTION 'Pick someone who messaged you about it.';
  END IF;
  PERFORM set_config('revmate.counter_update', 'on', true);
  UPDATE public.listings SET buyer_id = target_buyer WHERE id = target_listing;
  PERFORM set_config('revmate.counter_update', 'off', true);
  INSERT INTO public.notifications(user_id, actor_id, kind, message, action_url)
  VALUES (target_buyer, me, 'review_request',
    left('How was buying ' || v_listing.title || '? Leave a quick review.', 500),
    '/review/' || target_listing::text);
END;
$function$;
REVOKE EXECUTE ON FUNCTION public.set_listing_buyer(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.set_listing_buyer(uuid, uuid) TO authenticated, service_role;

-- 6 ------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS private.push_dispatches (
  notification_id uuid PRIMARY KEY REFERENCES public.notifications(id) ON DELETE CASCADE,
  token text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE private.push_dispatches ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON private.push_dispatches FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION private.dispatch_push_notification()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  -- This project's own send-push address (not a secret).
  function_url constant text := 'https://gtackixgmvfrxqelrato.supabase.co/functions/v1/send-push';
  push_token text;
BEGIN
  BEGIN
    IF NOT EXISTS (SELECT 1 FROM public.push_subscriptions WHERE user_id = NEW.user_id) THEN
      RETURN NEW;
    END IF;
    -- A single-use code for this notification only; send-push must hand it
    -- back to claim_push_dispatch() before it sends anything.
    push_token := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
    INSERT INTO private.push_dispatches(notification_id, token)
    VALUES (NEW.id, push_token)
    ON CONFLICT (notification_id) DO UPDATE SET token = EXCLUDED.token, created_at = now();
    PERFORM net.http_post(
      url := function_url,
      body := jsonb_build_object('notification_id', NEW.id),
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'x-push-token', push_token
      )
    );
  EXCEPTION WHEN OTHERS THEN
    RETURN NEW;
  END;
  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.claim_push_dispatch(p_notification_id uuid, p_token text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  claimed boolean;
BEGIN
  DELETE FROM private.push_dispatches WHERE created_at < now() - interval '1 hour';
  WITH gone AS (
    DELETE FROM private.push_dispatches
    WHERE notification_id = p_notification_id
      AND token = p_token
      AND created_at > now() - interval '5 minutes'
    RETURNING 1
  )
  SELECT EXISTS (SELECT 1 FROM gone) INTO claimed;
  RETURN claimed;
END;
$function$;
REVOKE EXECUTE ON FUNCTION public.claim_push_dispatch(uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_push_dispatch(uuid, text) TO service_role;
