-- Step 55: Invite friends (personal invite links, counts and badges).
-- Copy of drizzle/migrations/0101_invites.sql. Safe to re-run.

-- Invite friends: every member has a personal link (revmate.co.uk/i/<username>).
-- When someone joins from it, the new member's app claims the invite once, the
-- inviter gets a notification, and badges at 3 and 10 friends.
--
-- Only counts: who invited whom is never shown to other members. A claim only
-- works for a brand-new account (first 14 days), once, and never for yourself.
-- Safe to re-run.

BEGIN;

CREATE TABLE IF NOT EXISTS public.invites (
  invitee_id uuid PRIMARY KEY REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  inviter_id uuid NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (invitee_id <> inviter_id)
);
CREATE INDEX IF NOT EXISTS invites_inviter ON public.invites (inviter_id, created_at DESC);

ALTER TABLE public.invites ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.invites FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.invites TO service_role;

-- Called once by a new member's app with the username from the link they used.
CREATE OR REPLACE FUNCTION public.claim_invite(p_inviter text)
RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  me uuid := (SELECT auth.uid());
  handle text := lower(regexp_replace(btrim(coalesce(p_inviter, '')), '^@', ''));
  inviter uuid;
  my_name text;
  total integer;
BEGIN
  IF me IS NULL OR NOT private.is_active_account(me) THEN RETURN false; END IF;
  -- Only brand-new accounts, so nobody can be "invited" after the fact.
  IF NOT EXISTS (
    SELECT 1 FROM public.profiles WHERE user_id = me AND created_at > now() - interval '14 days'
  ) THEN
    RETURN false;
  END IF;
  IF EXISTS (SELECT 1 FROM public.invites WHERE invitee_id = me) THEN RETURN false; END IF;

  SELECT p.user_id INTO inviter FROM public.profiles p
  WHERE lower(regexp_replace(p.username, '^@', '')) = handle AND p.account_status = 'active'
  LIMIT 1;
  IF inviter IS NULL OR inviter = me THEN RETURN false; END IF;

  INSERT INTO public.invites (invitee_id, inviter_id) VALUES (me, inviter)
  ON CONFLICT DO NOTHING;

  SELECT username INTO my_name FROM public.profiles WHERE user_id = me;
  INSERT INTO public.notifications (user_id, actor_id, kind, message, action_url)
  VALUES (inviter, me, 'app_update',
    coalesce(my_name, 'A friend') || ' joined RevMate from your invite 🎉',
    '/u/' || regexp_replace(coalesce(my_name, ''), '^@', ''));

  SELECT count(*) INTO total FROM public.invites WHERE inviter_id = inviter;
  IF total >= 3 AND NOT EXISTS (
    SELECT 1 FROM public.user_badges WHERE user_id = inviter AND badge = 'recruiter'
  ) THEN
    INSERT INTO public.user_badges (user_id, badge) VALUES (inviter, 'recruiter') ON CONFLICT DO NOTHING;
    INSERT INTO public.notifications (user_id, actor_id, kind, message, action_url)
    VALUES (inviter, inviter, 'badge', 'You earned the Recruiter badge!', '/invite');
  END IF;
  IF total >= 10 AND NOT EXISTS (
    SELECT 1 FROM public.user_badges WHERE user_id = inviter AND badge = 'ambassador'
  ) THEN
    INSERT INTO public.user_badges (user_id, badge) VALUES (inviter, 'ambassador') ON CONFLICT DO NOTHING;
    INSERT INTO public.notifications (user_id, actor_id, kind, message, action_url)
    VALUES (inviter, inviter, 'badge', 'You earned the RevMate Ambassador badge!', '/invite');
  END IF;
  RETURN true;
END;
$$;

-- How many friends joined from my link, and the newest few (for the invite page).
CREATE OR REPLACE FUNCTION public.my_invites()
RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT jsonb_build_object(
    'joined', (SELECT count(*) FROM public.invites WHERE inviter_id = (SELECT auth.uid())),
    'recent', coalesce((
      SELECT jsonb_agg(jsonb_build_object('username', r.username, 'avatar_url', r.avatar_url))
      FROM (
        SELECT p.username, p.avatar_url
        FROM public.invites i JOIN public.profiles p ON p.user_id = i.invitee_id
        WHERE i.inviter_id = (SELECT auth.uid()) AND p.account_status = 'active'
        ORDER BY i.created_at DESC
        LIMIT 5
      ) r
    ), '[]'::jsonb)
  );
$$;

-- Admin: who brings in the most new members.
CREATE OR REPLACE FUNCTION public.admin_top_inviters(p_days integer DEFAULT 30)
RETURNS TABLE (username text, avatar_url text, joined integer)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  actor uuid := (SELECT auth.uid());
BEGIN
  IF actor IS NULL OR NOT private.is_active_account(actor) OR NOT private.is_revmate_admin(actor) THEN
    RAISE EXCEPTION 'Only active RevMate admins can see this';
  END IF;
  RETURN QUERY
  SELECT p.username, p.avatar_url, count(*)::integer
  FROM public.invites i JOIN public.profiles p ON p.user_id = i.inviter_id
  WHERE i.created_at > now() - make_interval(days => greatest(1, least(coalesce(p_days, 30), 3650)))
  GROUP BY p.username, p.avatar_url
  ORDER BY count(*) DESC, max(i.created_at) DESC
  LIMIT 20;
END;
$$;

REVOKE ALL ON FUNCTION public.claim_invite(text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.my_invites() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.admin_top_inviters(integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.claim_invite(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.my_invites() TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_top_inviters(integer) TO authenticated;

COMMIT;
