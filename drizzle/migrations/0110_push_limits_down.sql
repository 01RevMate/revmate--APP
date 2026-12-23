-- Restores the 0096 push trigger (no quiet hours or caps).
BEGIN;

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

DROP FUNCTION IF EXISTS private.push_allowed(uuid, text);
DROP INDEX IF EXISTS private.push_dispatches_created_idx;

COMMIT;
