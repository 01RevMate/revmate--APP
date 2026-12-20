-- Step 59: Admin → People overview (activity, where people came from, garage/advert/message counts).
-- Copy of drizzle/migrations/0105_admin_people.sql. Safe to re-run.

-- Admin → People overview. One row per member for admins only: when they
-- joined and were last active, where they came from (signup campaign and
-- inviter), how many cars are in their garage and for sale, and message
-- activity as counts and a last-sent time. Message text is never read or
-- returned. Read-only; nothing is stored.
-- Safe to run more than once. Rollback: 0105_admin_people_down.sql.

CREATE OR REPLACE FUNCTION public.admin_people_overview()
RETURNS TABLE (
  user_id uuid,
  last_sign_in_at timestamptz,
  source text,
  campaign text,
  landing text,
  invited_by text,
  garage_cars integer,
  adverts_live integer,
  posts integer,
  chats integer,
  messages_7d integer,
  messages_30d integer,
  messages_total integer,
  last_message_at timestamptz
)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
#variable_conflict use_column
BEGIN
  IF NOT private.is_revmate_admin(auth.uid()) THEN
    RAISE EXCEPTION 'Admins only' USING ERRCODE = 'insufficient_privilege';
  END IF;
  RETURN QUERY
  SELECT
    p.user_id,
    u.last_sign_in_at,
    s.source,
    s.campaign,
    s.landing,
    inviter.username,
    (SELECT count(*)::int FROM public.garage_cars g WHERE g.user_id = p.user_id AND g.ownership_status = 'current'),
    (SELECT count(*)::int FROM public.listings l WHERE l.user_id = p.user_id AND l.status = 'active'),
    (SELECT count(*)::int FROM public.posts po WHERE po.user_id = p.user_id),
    (SELECT count(*)::int FROM public.conversations c WHERE c.user_a = p.user_id OR c.user_b = p.user_id),
    m.week, m.month, m.total, m.last_at
  FROM public.profiles p
  LEFT JOIN auth.users u ON u.id = p.user_id
  LEFT JOIN public.signup_sources s ON s.user_id = p.user_id
  LEFT JOIN public.invites i ON i.invitee_id = p.user_id
  LEFT JOIN public.profiles inviter ON inviter.user_id = i.inviter_id
  LEFT JOIN LATERAL (
    SELECT
      count(*) FILTER (WHERE msg.created_at > now() - interval '7 days')::int AS week,
      count(*) FILTER (WHERE msg.created_at > now() - interval '30 days')::int AS month,
      count(*)::int AS total,
      max(msg.created_at) AS last_at
    FROM public.messages msg
    WHERE msg.sender_id = p.user_id
  ) m ON true;
END;
$$;
REVOKE ALL ON FUNCTION public.admin_people_overview() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_people_overview() TO authenticated;
