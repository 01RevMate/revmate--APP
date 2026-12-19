-- Step 53: RevMate Team inbox (admins message members as RevMate Team).
-- Copy of drizzle/migrations/0100_team_inbox.sql. Safe to re-run.

-- RevMate Team inbox: admins message one member or a group as "RevMate Team",
-- members reply in one private chat, and every admin sees the replies.
--
-- Kept apart from member-to-member messages, so their rules are untouched.
-- Members never see which admin wrote a message. Like other messaging it is
-- for members aged 16+ (younger members still get bell announcements).
-- Everything goes through the functions below; nobody reads the tables directly.
-- Safe to re-run.

BEGIN;

CREATE TABLE IF NOT EXISTS public.team_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id uuid NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  from_team boolean NOT NULL,
  -- The admin who wrote a team message, or the member for a reply.
  sender_id uuid REFERENCES public.profiles(user_id) ON DELETE SET NULL,
  body text NOT NULL CHECK (char_length(btrim(body)) BETWEEN 1 AND 2000),
  link text CHECK (link IS NULL OR (link LIKE '/%' AND link NOT LIKE '//%' AND char_length(link) <= 200)),
  broadcast_id uuid,
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS team_messages_member_created
  ON public.team_messages (member_id, created_at DESC);
CREATE INDEX IF NOT EXISTS team_messages_unread_replies
  ON public.team_messages (created_at DESC) WHERE NOT from_team AND read_at IS NULL;

CREATE TABLE IF NOT EXISTS public.team_broadcasts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sent_by uuid REFERENCES public.profiles(user_id) ON DELETE SET NULL,
  audience text NOT NULL,
  make text,
  body text NOT NULL,
  link text,
  recipients integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Members who'd rather not get group messages (direct ones still arrive).
CREATE TABLE IF NOT EXISTS public.team_preferences (
  member_id uuid PRIMARY KEY REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  mute_group boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.team_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.team_broadcasts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.team_preferences ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.team_messages, public.team_broadcasts, public.team_preferences
  FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.team_messages, public.team_broadcasts, public.team_preferences TO service_role;

-- ---------------------------------------------------------------- helpers

CREATE OR REPLACE FUNCTION private.team_admin_check()
RETURNS uuid
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  actor uuid := (SELECT auth.uid());
BEGIN
  IF actor IS NULL OR NOT private.is_active_account(actor) OR NOT private.is_revmate_admin(actor) THEN
    RAISE EXCEPTION 'Only active RevMate admins can use the Team inbox';
  END IF;
  RETURN actor;
END;
$$;
REVOKE ALL ON FUNCTION private.team_admin_check() FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION private.team_clean_link(raw text)
RETURNS text
LANGUAGE plpgsql IMMUTABLE SET search_path = '' AS $$
DECLARE
  l text := nullif(btrim(coalesce(raw, '')), '');
BEGIN
  IF l IS NULL THEN RETURN NULL; END IF;
  IF l NOT LIKE '/%' OR l LIKE '//%' OR char_length(l) > 200 THEN
    RAISE EXCEPTION 'Links must be a RevMate page, like /sell or /meets';
  END IF;
  RETURN l;
END;
$$;
REVOKE ALL ON FUNCTION private.team_clean_link(text) FROM PUBLIC, anon, authenticated;

-- Who a group message goes to. Active members aged 16+, never the sender,
-- never members who muted group messages.
CREATE OR REPLACE FUNCTION private.team_audience(p_audience text, p_make text, p_actor uuid)
RETURNS TABLE (member_id uuid)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT p.user_id
  FROM public.profiles p
  WHERE p.account_status = 'active'
    AND p.user_id <> p_actor
    AND private.age_at_least(p.user_id, 16)
    AND NOT EXISTS (
      SELECT 1 FROM public.team_preferences tp WHERE tp.member_id = p.user_id AND tp.mute_group
    )
    AND CASE p_audience
      WHEN 'everyone' THEN true
      WHEN 'not_posted' THEN
        NOT EXISTS (SELECT 1 FROM public.posts x WHERE x.user_id = p.user_id)
        AND NOT EXISTS (SELECT 1 FROM public.listings x WHERE x.user_id = p.user_id)
      WHEN 'sellers' THEN
        EXISTS (SELECT 1 FROM public.listings x WHERE x.user_id = p.user_id AND x.status = 'active')
      WHEN 'no_garage' THEN
        NOT EXISTS (SELECT 1 FROM public.garage_cars x WHERE x.user_id = p.user_id)
      WHEN 'inactive' THEN
        p.last_active_on IS NULL OR p.last_active_on < current_date - 14
      WHEN 'make' THEN
        EXISTS (
          SELECT 1 FROM public.garage_cars x
          WHERE x.user_id = p.user_id
            AND coalesce(x.ownership_status, 'current') <> 'previous'
            AND lower(btrim(x.make)) = lower(btrim(coalesce(p_make, '')))
        )
      ELSE false
    END
$$;
REVOKE ALL ON FUNCTION private.team_audience(text, text, uuid) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION private.team_bell(p_member uuid, p_actor uuid, p_body text)
RETURNS void
LANGUAGE sql SECURITY DEFINER SET search_path = '' AS $$
  INSERT INTO public.notifications (user_id, actor_id, kind, message, action_url)
  VALUES (
    p_member, p_actor, 'app_update',
    'RevMate Team: ' || left(regexp_replace(btrim(p_body), '\s+', ' ', 'g'), 120),
    '/messages/revmate-team'
  );
$$;
REVOKE ALL ON FUNCTION private.team_bell(uuid, uuid, text) FROM PUBLIC, anon, authenticated;

-- ---------------------------------------------------------------- admins

-- How many members a group message would reach (shown before sending).
CREATE OR REPLACE FUNCTION public.team_audience_count(p_audience text, p_make text DEFAULT NULL)
RETURNS integer
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  actor uuid := private.team_admin_check();
BEGIN
  RETURN (SELECT count(*)::integer FROM private.team_audience(p_audience, p_make, actor));
END;
$$;

CREATE OR REPLACE FUNCTION public.team_send_group(
  p_audience text, p_body text, p_link text DEFAULT NULL, p_make text DEFAULT NULL
)
RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  actor uuid := private.team_admin_check();
  clean_body text := btrim(coalesce(p_body, ''));
  clean_link text := private.team_clean_link(p_link);
  b_id uuid := gen_random_uuid();
  sent integer;
BEGIN
  IF char_length(clean_body) < 2 OR char_length(clean_body) > 2000 THEN
    RAISE EXCEPTION 'Write a message between 2 and 2,000 characters';
  END IF;
  IF p_audience = 'make' AND nullif(btrim(coalesce(p_make, '')), '') IS NULL THEN
    RAISE EXCEPTION 'Choose a car make';
  END IF;
  IF (SELECT count(*) FROM public.team_broadcasts WHERE created_at > now() - interval '24 hours') >= 5 THEN
    RAISE EXCEPTION 'That''s 5 group messages in 24 hours. Try again tomorrow so members don''t get too many.';
  END IF;

  INSERT INTO public.team_messages (member_id, from_team, sender_id, body, link, broadcast_id)
  SELECT a.member_id, true, actor, clean_body, clean_link, b_id
  FROM private.team_audience(p_audience, p_make, actor) a;
  GET DIAGNOSTICS sent = ROW_COUNT;

  INSERT INTO public.notifications (user_id, actor_id, kind, message, action_url)
  SELECT m.member_id, actor, 'app_update',
    'RevMate Team: ' || left(regexp_replace(clean_body, '\s+', ' ', 'g'), 120),
    '/messages/revmate-team'
  FROM public.team_messages m WHERE m.broadcast_id = b_id;

  INSERT INTO public.team_broadcasts (id, sent_by, audience, make, body, link, recipients)
  VALUES (b_id, actor, p_audience, nullif(btrim(coalesce(p_make, '')), ''), clean_body, clean_link, sent);
  RETURN sent;
END;
$$;

CREATE OR REPLACE FUNCTION public.team_send_direct(p_username text, p_body text, p_link text DEFAULT NULL)
RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  actor uuid := private.team_admin_check();
  clean_body text := btrim(coalesce(p_body, ''));
  clean_link text := private.team_clean_link(p_link);
  handle text := lower(regexp_replace(btrim(coalesce(p_username, '')), '^@', ''));
  target uuid;
BEGIN
  IF char_length(clean_body) < 1 OR char_length(clean_body) > 2000 THEN
    RAISE EXCEPTION 'Write a message up to 2,000 characters';
  END IF;
  SELECT p.user_id INTO target FROM public.profiles p
  WHERE lower(regexp_replace(p.username, '^@', '')) = handle AND p.account_status = 'active'
  LIMIT 1;
  IF target IS NULL THEN RAISE EXCEPTION 'No active member called @%', handle; END IF;
  IF target = actor THEN RAISE EXCEPTION 'You can''t message yourself'; END IF;
  IF NOT private.age_at_least(target, 16) THEN
    RAISE EXCEPTION 'This member is under 16, so they can''t get messages. Use the bell announcement instead.';
  END IF;
  INSERT INTO public.team_messages (member_id, from_team, sender_id, body, link)
  VALUES (target, true, actor, clean_body, clean_link);
  PERFORM private.team_bell(target, actor, clean_body);
  -- Writing to them answers anything they sent.
  UPDATE public.team_messages SET read_at = now()
  WHERE member_id = target AND NOT from_team AND read_at IS NULL;
  RETURN target;
END;
$$;

-- One row per member who has a Team chat, newest first.
CREATE OR REPLACE FUNCTION public.team_inbox()
RETURNS TABLE (
  member_id uuid, username text, avatar_url text, last_body text, last_from_team boolean,
  last_at timestamptz, unread integer
)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  actor uuid := private.team_admin_check();
BEGIN
  RETURN QUERY
  SELECT p.user_id, p.username, p.avatar_url, last.body, last.from_team, last.created_at,
    (SELECT count(*)::integer FROM public.team_messages u
     WHERE u.member_id = p.user_id AND NOT u.from_team AND u.read_at IS NULL)
  FROM (
    SELECT DISTINCT ON (m.member_id) m.member_id, m.body, m.from_team, m.created_at
    FROM public.team_messages m
    -- Group messages alone don't fill the inbox; a reply or a direct message does.
    WHERE m.broadcast_id IS NULL OR EXISTS (
      SELECT 1 FROM public.team_messages r WHERE r.member_id = m.member_id AND NOT r.from_team
    )
    ORDER BY m.member_id, m.created_at DESC
  ) last
  JOIN public.profiles p ON p.user_id = last.member_id
  ORDER BY last.created_at DESC
  LIMIT 200;
END;
$$;

CREATE OR REPLACE FUNCTION public.team_thread(p_member uuid)
RETURNS TABLE (
  id uuid, from_team boolean, body text, link text, created_at timestamptz,
  read_at timestamptz, sender_username text
)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  actor uuid := private.team_admin_check();
BEGIN
  UPDATE public.team_messages t SET read_at = now()
  WHERE t.member_id = p_member AND NOT t.from_team AND t.read_at IS NULL;
  RETURN QUERY
  SELECT m.id, m.from_team, m.body, m.link, m.created_at, m.read_at, s.username
  FROM public.team_messages m
  LEFT JOIN public.profiles s ON s.user_id = m.sender_id
  WHERE m.member_id = p_member
  ORDER BY m.created_at DESC
  LIMIT 200;
END;
$$;

CREATE OR REPLACE FUNCTION public.team_recent_broadcasts()
RETURNS TABLE (
  id uuid, audience text, make text, body text, recipients integer, created_at timestamptz,
  replies integer
)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  actor uuid := private.team_admin_check();
BEGIN
  RETURN QUERY
  SELECT b.id, b.audience, b.make, b.body, b.recipients, b.created_at,
    (SELECT count(DISTINCT r.member_id)::integer FROM public.team_messages r
     WHERE NOT r.from_team AND r.created_at >= b.created_at
       AND r.member_id IN (SELECT m.member_id FROM public.team_messages m WHERE m.broadcast_id = b.id))
  FROM public.team_broadcasts b
  ORDER BY b.created_at DESC
  LIMIT 20;
END;
$$;

-- ---------------------------------------------------------------- members

-- My chat with RevMate Team. Never says which admin wrote a message.
CREATE OR REPLACE FUNCTION public.team_my_messages()
RETURNS TABLE (id uuid, from_team boolean, body text, link text, created_at timestamptz, read_at timestamptz)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT m.id, m.from_team, m.body, m.link, m.created_at, m.read_at
  FROM public.team_messages m
  WHERE m.member_id = (SELECT auth.uid())
  ORDER BY m.created_at DESC
  LIMIT 200;
$$;

CREATE OR REPLACE FUNCTION public.team_my_unread()
RETURNS integer
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT count(*)::integer FROM public.team_messages m
  WHERE m.member_id = (SELECT auth.uid()) AND m.from_team AND m.read_at IS NULL;
$$;

CREATE OR REPLACE FUNCTION public.team_mark_read()
RETURNS void
LANGUAGE sql SECURITY DEFINER SET search_path = '' AS $$
  UPDATE public.team_messages SET read_at = now()
  WHERE member_id = (SELECT auth.uid()) AND from_team AND read_at IS NULL;
$$;

CREATE OR REPLACE FUNCTION public.team_reply(p_body text)
RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  me uuid := (SELECT auth.uid());
  clean_body text := btrim(coalesce(p_body, ''));
  new_id uuid;
  sender_name text;
BEGIN
  IF me IS NULL OR NOT private.is_active_account(me) THEN
    RAISE EXCEPTION 'Sign in to message RevMate Team';
  END IF;
  IF NOT private.age_at_least(me, 16) THEN
    RAISE EXCEPTION 'Messaging is for members aged 16 and over';
  END IF;
  IF char_length(clean_body) < 1 OR char_length(clean_body) > 2000 THEN
    RAISE EXCEPTION 'Write a message up to 2,000 characters';
  END IF;
  IF (SELECT count(*) FROM public.team_messages
      WHERE member_id = me AND NOT from_team AND created_at > now() - interval '1 hour') >= 20 THEN
    RAISE EXCEPTION 'You''ve sent a lot of messages. Please wait a little before sending more.';
  END IF;
  INSERT INTO public.team_messages (member_id, from_team, sender_id, body)
  VALUES (me, false, me, clean_body) RETURNING id INTO new_id;

  -- Tell the admins (once per member per hour, so a chat doesn't flood the bell).
  IF NOT EXISTS (
    SELECT 1 FROM public.team_messages
    WHERE member_id = me AND NOT from_team AND id <> new_id AND created_at > now() - interval '1 hour'
  ) THEN
    SELECT p.username INTO sender_name FROM public.profiles p WHERE p.user_id = me;
    INSERT INTO public.notifications (user_id, actor_id, kind, message, action_url)
    SELECT a.user_id, me, 'app_update',
      'Team inbox: ' || coalesce(sender_name, 'A member') || ' wrote "' ||
        left(regexp_replace(clean_body, '\s+', ' ', 'g'), 80) || '"',
      '/admin?section=inbox'
    FROM public.profiles a
    WHERE a.role = 'admin' AND a.account_status = 'active' AND a.user_id <> me;
  END IF;
  RETURN new_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.team_my_preferences()
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT coalesce(
    (SELECT tp.mute_group FROM public.team_preferences tp WHERE tp.member_id = (SELECT auth.uid())),
    false
  );
$$;

CREATE OR REPLACE FUNCTION public.team_set_mute_group(p_muted boolean)
RETURNS void
LANGUAGE sql SECURITY DEFINER SET search_path = '' AS $$
  INSERT INTO public.team_preferences (member_id, mute_group, updated_at)
  SELECT (SELECT auth.uid()), coalesce(p_muted, false), now()
  WHERE (SELECT auth.uid()) IS NOT NULL
  ON CONFLICT (member_id) DO UPDATE SET mute_group = excluded.mute_group, updated_at = now();
$$;

DO $$
DECLARE
  fn text;
BEGIN
  FOREACH fn IN ARRAY ARRAY[
    'public.team_audience_count(text, text)',
    'public.team_send_group(text, text, text, text)',
    'public.team_send_direct(text, text, text)',
    'public.team_inbox()',
    'public.team_thread(uuid)',
    'public.team_recent_broadcasts()',
    'public.team_my_messages()',
    'public.team_my_unread()',
    'public.team_mark_read()',
    'public.team_reply(text)',
    'public.team_my_preferences()',
    'public.team_set_mute_group(boolean)'
  ] LOOP
    EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC, anon', fn);
    EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO authenticated', fn);
  END LOOP;
END;
$$;

COMMIT;
