CREATE TABLE public.conversation_preferences (
  user_id uuid NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  conversation_id uuid NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  muted boolean NOT NULL DEFAULT false,
  cleared_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, conversation_id)
);
CREATE INDEX conversation_preferences_conversation_idx ON public.conversation_preferences(conversation_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.conversation_preferences TO authenticated;
GRANT ALL ON public.conversation_preferences TO service_role;
ALTER TABLE public.conversation_preferences ENABLE ROW LEVEL SECURITY;
CREATE POLICY conversation_preferences_select ON public.conversation_preferences FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));
CREATE POLICY conversation_preferences_insert ON public.conversation_preferences FOR INSERT TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()) AND conversation_id IN (
    SELECT c.id FROM public.conversations c WHERE (SELECT auth.uid()) IN (c.user_a, c.user_b)));
CREATE POLICY conversation_preferences_update ON public.conversation_preferences FOR UPDATE TO authenticated
  USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY conversation_preferences_delete ON public.conversation_preferences FOR DELETE TO authenticated
  USING (user_id = (SELECT auth.uid()));

GRANT DELETE ON public.messages TO authenticated;
CREATE POLICY "Senders unsend their own messages" ON public.messages FOR DELETE TO authenticated
  USING (sender_id = (SELECT auth.uid()));

CREATE OR REPLACE FUNCTION private.notify_message_activity()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  recipient uuid;
  sender_username text;
  notification_message text;
BEGIN
  SELECT CASE WHEN c.user_a = NEW.sender_id THEN c.user_b ELSE c.user_a END
  INTO recipient
  FROM public.conversations c
  WHERE c.id = NEW.conversation_id AND NEW.sender_id IN (c.user_a, c.user_b);

  IF recipient IS NULL OR private.users_are_blocked(recipient, NEW.sender_id) THEN
    RETURN NEW;
  END IF;

  IF EXISTS (SELECT 1 FROM public.conversation_preferences cp
             WHERE cp.user_id = recipient AND cp.conversation_id = NEW.conversation_id AND cp.muted) THEN
    RETURN NEW;
  END IF;

  SELECT p.username INTO sender_username FROM public.profiles p WHERE p.user_id = NEW.sender_id;

  notification_message := CASE
    WHEN NEW.image_path IS NOT NULL AND btrim(NEW.body) = '' THEN 'sent you a photo'
    ELSE 'sent you a message'
  END;

  IF NOT EXISTS (
    SELECT 1 FROM public.notifications n
    WHERE n.user_id = recipient AND n.actor_id = NEW.sender_id AND n.kind = 'message'
      AND n.created_at > now() - interval '1 minute'
  ) THEN
    INSERT INTO public.notifications(user_id, actor_id, kind, message, action_url)
    VALUES (recipient, NEW.sender_id, 'message', notification_message, '/messages/' || sender_username);
  END IF;

  RETURN NEW;
END;
$function$;