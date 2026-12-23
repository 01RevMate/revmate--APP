-- Step 64: Phone push limits (quiet hours 10pm-8am, nudge and like caps). The bell is unchanged.
-- Copy of drizzle/migrations/0110_push_limits.sql. Safe to re-run.

-- Phone push limits (0110). Every notification still lands in the bell;
-- these rules only decide whether the phone also buzzes.
--   * Quiet hours 10pm–8am UK: only person-to-person, time-sensitive kinds
--     (messages, offers, swaps, auctions, charger requests, orders) buzz.
--   * Nudges (app tips, recaps, ranks, badges, reminders): at most 2 buzzes a
--     day, and none while the last 3 nudge buzzes are all still unread
--     (someone ignoring them gets left alone until they open one).
--   * Likes: at most 3 like buzzes an hour.
-- Same send path and single-use code as 0096; only checks were added in
-- front. Rollback: 0110_push_limits_down.sql (restores the 0096 version).

BEGIN;

CREATE OR REPLACE FUNCTION private.push_allowed(p_user uuid, p_kind text)
RETURNS boolean
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  hr int := extract(hour FROM now() AT TIME ZONE 'Europe/London');
  urgent constant text[] := ARRAY['message','offer','offer_update','swap','swap_update',
    'auction_bid','auction_outbid','auction_won','auction_ended','charge_request',
    'charge_update','order_update'];
  nudges constant text[] := ARRAY['app_update','weekly_recap','rank_up','car_of_week',
    'challenge','resolve_prompt','badge','review_request','mot_reminder','tax_reminder',
    'meet_reminder','search_alert','price_drop'];
  likes constant text[] := ARRAY['like','car_like','comment_like'];
BEGIN
  IF p_kind = ANY (urgent) THEN RETURN true; END IF;
  IF hr >= 22 OR hr < 8 THEN RETURN false; END IF;
  IF p_kind = ANY (nudges) THEN
    IF (SELECT count(*) FROM private.push_dispatches d
        JOIN public.notifications n ON n.id = d.notification_id
        WHERE n.user_id = p_user AND n.kind = ANY (nudges)
          AND d.created_at > now() - interval '24 hours') >= 2 THEN
      RETURN false;
    END IF;
    IF (SELECT count(*) = 3 AND bool_and(x.read_at IS NULL) FROM (
          SELECT n.read_at FROM private.push_dispatches d
          JOIN public.notifications n ON n.id = d.notification_id
          WHERE n.user_id = p_user AND n.kind = ANY (nudges)
          ORDER BY d.created_at DESC LIMIT 3) x) THEN
      RETURN false;
    END IF;
  END IF;
  IF p_kind = ANY (likes) AND (
      SELECT count(*) FROM private.push_dispatches d
      JOIN public.notifications n ON n.id = d.notification_id
      WHERE n.user_id = p_user AND n.kind = ANY (likes)
        AND d.created_at > now() - interval '1 hour') >= 3 THEN
    RETURN false;
  END IF;
  RETURN true;
END;
$$;
REVOKE ALL ON FUNCTION private.push_allowed(uuid, text) FROM PUBLIC, anon, authenticated;

CREATE INDEX IF NOT EXISTS push_dispatches_created_idx ON private.push_dispatches (created_at DESC);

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
    -- Quiet hours and caps (0110). The bell still shows it either way.
    IF NOT private.push_allowed(NEW.user_id, NEW.kind) THEN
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

COMMIT;
