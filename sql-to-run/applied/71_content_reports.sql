-- 0117: Report a profile, a comment or a story.
--
-- Posts, adverts, businesses, reviews and photos could already be reported;
-- profiles, comments and stories couldn't. This adds one reports table for
-- the three, filled only through public.report_content():
--  * Public content only (no group, friends-only or private messages):
--    the reporter must be signed in, active, and able to see the thing under
--    the same rules as the live read policies:
--      profile  0014 "Visible profiles are viewable" (active and no block
--               either way, or a profile you blocked yourself);
--      comment  0014 "Visible post comments are viewable" (author active,
--               post visible via can_view_post) AND the post is public,
--               not in a group, and published;
--      story    0033 "Live stories are viewable" (not expired, author
--               active, no block either way).
--    Anything else reads as "Not found" (same answer as missing).
--  * Who is being reported is worked out by the database, never sent by
--    the app. You can't report yourself.
--  * One report per person per item; at most 10 new reports a day each,
--    serialised per reporter with a transaction lock so parallel requests
--    can't slip past the limit.
--  * Nothing private is copied: no messages are read or stored. The admin
--    queue shows the reporter's reason/words and a live look at the item
--    only while it is still public (comments on posts that became private
--    or moved into a group are not shown).
-- Reporters see only their own reports; only admins see the queue and
-- mark reports dismissed/actioned. Blocking keeps using public.user_blocks.
--
-- Additive and re-runnable. Rollback: 0117_content_reports_down.sql

CREATE TABLE IF NOT EXISTS public.content_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  target_type text NOT NULL CHECK (target_type IN ('profile', 'comment', 'story')),
  target_id uuid NOT NULL,
  reporter_id uuid NOT NULL REFERENCES public.profiles (user_id) ON DELETE CASCADE,
  reported_user_id uuid NOT NULL REFERENCES public.profiles (user_id) ON DELETE CASCADE,
  reason public.post_report_reason NOT NULL,
  details text NOT NULL DEFAULT '' CHECK (char_length(details) <= 500),
  status public.post_report_status NOT NULL DEFAULT 'open',
  reviewed_by uuid REFERENCES public.profiles (user_id) ON DELETE SET NULL,
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (target_type, target_id, reporter_id)
);
CREATE INDEX IF NOT EXISTS content_reports_queue ON public.content_reports (status, created_at DESC);
CREATE INDEX IF NOT EXISTS content_reports_reporter ON public.content_reports (reporter_id, created_at DESC);
CREATE INDEX IF NOT EXISTS content_reports_reported ON public.content_reports (reported_user_id, created_at DESC);

REVOKE ALL ON public.content_reports FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.content_reports TO authenticated;
GRANT ALL ON public.content_reports TO service_role;
ALTER TABLE public.content_reports ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Reporters see their own content reports" ON public.content_reports;
CREATE POLICY "Reporters see their own content reports" ON public.content_reports
  FOR SELECT TO authenticated USING ((SELECT auth.uid()) = reporter_id);
DROP POLICY IF EXISTS "Admins see content reports" ON public.content_reports;
CREATE POLICY "Admins see content reports" ON public.content_reports
  FOR SELECT TO authenticated USING (private.is_revmate_admin((SELECT auth.uid())));

CREATE OR REPLACE FUNCTION public.report_content(
  p_type text, p_id uuid, p_reason text, p_details text DEFAULT ''
) RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $fn$
DECLARE
  me uuid := (SELECT auth.uid());
  owner uuid;
  why public.post_report_reason;
BEGIN
  IF me IS NULL OR NOT private.is_active_account(me) THEN
    RAISE EXCEPTION 'Sign in to report';
  END IF;
  BEGIN
    why := p_reason::public.post_report_reason;
  EXCEPTION WHEN invalid_text_representation THEN
    RAISE EXCEPTION 'Pick a reason';
  END;

  IF p_type = 'profile' THEN
    SELECT p.user_id INTO owner FROM public.profiles p
    WHERE p.user_id = p_id
      AND (
        (p.account_status = 'active' AND NOT private.users_are_blocked(p.user_id, me))
        OR p.user_id = me
        OR private.viewer_blocked_profile(me, p.user_id)
      );
  ELSIF p_type = 'comment' THEN
    SELECT c.user_id INTO owner
    FROM public.post_comments c
    JOIN public.posts po ON po.id = c.post_id
    WHERE c.id = p_id
      AND private.is_active_account(c.user_id)
      AND private.can_view_post(c.post_id, me)
      AND po.group_id IS NULL
      AND po.audience = 'public'
      AND po.moderation_status = 'published'
      AND NOT private.users_are_blocked(c.user_id, me);
  ELSIF p_type = 'story' THEN
    SELECT s.user_id INTO owner FROM public.stories s
    WHERE s.id = p_id
      AND s.expires_at > now()
      AND private.is_active_account(s.user_id)
      AND NOT private.users_are_blocked(s.user_id, me);
  ELSE
    RAISE EXCEPTION 'That can''t be reported here';
  END IF;

  -- Hidden from them: same answer as missing.
  IF owner IS NULL THEN
    RAISE EXCEPTION 'Not found';
  END IF;
  IF owner = me THEN RAISE EXCEPTION 'You can''t report yourself'; END IF;

  -- One reporter at a time: parallel requests from the same person queue
  -- here until the first commits, so the count below is always up to date.
  PERFORM pg_advisory_xact_lock(hashtextextended('content_reports:' || me::text, 0));

  IF EXISTS (
    SELECT 1 FROM public.content_reports
    WHERE target_type = p_type AND target_id = p_id AND reporter_id = me
  ) THEN
    RETURN 'already';
  END IF;
  IF (SELECT count(*) FROM public.content_reports
      WHERE reporter_id = me AND created_at > now() - interval '24 hours') >= 10 THEN
    RAISE EXCEPTION 'You''ve sent a lot of reports today. Try again tomorrow.';
  END IF;

  INSERT INTO public.content_reports (target_type, target_id, reporter_id, reported_user_id, reason, details)
  VALUES (p_type, p_id, me, owner, why, left(btrim(coalesce(p_details, '')), 500))
  ON CONFLICT (target_type, target_id, reporter_id) DO NOTHING;
  RETURN 'reported';
END; $fn$;
REVOKE ALL ON FUNCTION public.report_content(text, uuid, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.report_content(text, uuid, text, text) TO authenticated;

-- Admin queue: the report plus a live look at the public item.
CREATE OR REPLACE FUNCTION public.admin_content_reports(p_status text DEFAULT 'open')
RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $fn$
BEGIN
  IF NOT private.is_revmate_admin((SELECT auth.uid())) THEN RAISE EXCEPTION 'Admins only'; END IF;
  RETURN coalesce((
    SELECT jsonb_agg(row_to_json(x) ORDER BY x.created_at DESC) FROM (
      SELECT r.id, r.target_type, r.target_id, r.reason, r.details, r.status, r.created_at,
        rp.username AS reporter_username,
        r.reported_user_id, tp.username AS reported_username, tp.account_status AS reported_status,
        (SELECT count(*) FROM public.content_reports o
          WHERE o.reported_user_id = r.reported_user_id AND o.status = 'open') AS open_on_person,
        -- The preview shows the item only while it is still public; otherwise
        -- just why it isn't (no text, media or link), so the report itself
        -- (reason, words, people, status) stays actionable. NULL = deleted.
        CASE r.target_type
          WHEN 'comment' THEN (SELECT CASE
              WHEN po.id IS NULL OR NOT private.is_active_account(po.user_id) THEN jsonb_build_object('hidden', 'removed')
              WHEN NOT private.is_active_account(c.user_id) THEN jsonb_build_object('hidden', 'account')
              WHEN po.moderation_status <> 'published' THEN jsonb_build_object('hidden', 'removed')
              WHEN po.group_id IS NOT NULL THEN jsonb_build_object('hidden', 'group')
              WHEN po.audience <> 'public' THEN jsonb_build_object('hidden', 'private')
              ELSE jsonb_build_object('text', left(c.body, 280), 'post_id', c.post_id)
            END
            FROM public.post_comments c LEFT JOIN public.posts po ON po.id = c.post_id
            WHERE c.id = r.target_id)
          WHEN 'story' THEN (SELECT CASE
              WHEN s.expires_at IS NULL OR s.expires_at <= now() THEN jsonb_build_object('hidden', 'ended')
              WHEN NOT private.is_active_account(s.user_id) THEN jsonb_build_object('hidden', 'account')
              ELSE jsonb_build_object('text', left(coalesce(s.caption, ''), 280),
                'media_url', s.media_url, 'media_type', s.media_type)
            END
            FROM public.stories s WHERE s.id = r.target_id)
          -- Profiles: only the existing username (there is no display name).
          ELSE (SELECT CASE
              WHEN p.account_status::text <> 'active' THEN jsonb_build_object('hidden', 'account')
              ELSE jsonb_build_object('username', p.username)
            END
            FROM public.profiles p WHERE p.user_id = r.target_id)
        END AS item
      FROM public.content_reports r
      LEFT JOIN public.profiles rp ON rp.user_id = r.reporter_id
      LEFT JOIN public.profiles tp ON tp.user_id = r.reported_user_id
      WHERE p_status = 'all' OR r.status::text = p_status
      ORDER BY r.created_at DESC
      LIMIT 200
    ) x
  ), '[]'::jsonb);
END; $fn$;
REVOKE ALL ON FUNCTION public.admin_content_reports(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_content_reports(text) TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_review_content_report(p_id uuid, p_status text)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $fn$
DECLARE me uuid := (SELECT auth.uid());
BEGIN
  IF NOT private.is_revmate_admin(me) THEN RAISE EXCEPTION 'Admins only'; END IF;
  IF p_status NOT IN ('open', 'dismissed', 'actioned') THEN RAISE EXCEPTION 'Unknown status'; END IF;
  UPDATE public.content_reports
  SET status = p_status::public.post_report_status,
      reviewed_by = CASE WHEN p_status = 'open' THEN NULL ELSE me END,
      reviewed_at = CASE WHEN p_status = 'open' THEN NULL ELSE now() END
  WHERE id = p_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Report not found'; END IF;
END; $fn$;
REVOKE ALL ON FUNCTION public.admin_review_content_report(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_review_content_report(uuid, text) TO authenticated;
