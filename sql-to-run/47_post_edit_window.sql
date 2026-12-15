-- Members can edit their own post text for 24 hours after publishing.
-- Other post workflows (moderation, reactions and fault resolution) are unchanged.

ALTER TABLE public.posts
  ADD COLUMN IF NOT EXISTS edited_at timestamp with time zone;

CREATE OR REPLACE FUNCTION private.guard_post_edit()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  -- Updates that do not touch the post text or its edited marker keep their
  -- existing behaviour, including group moderation and fault resolution.
  IF NEW.body IS NOT DISTINCT FROM OLD.body
    AND NEW.edited_at IS NOT DISTINCT FROM OLD.edited_at THEN
    RETURN NEW;
  END IF;

  IF (SELECT auth.uid()) IS DISTINCT FROM OLD.user_id THEN
    RAISE EXCEPTION 'Only the post author can edit this post';
  END IF;

  IF OLD.created_at <= now() - interval '24 hours' THEN
    RAISE EXCEPTION 'Posts can only be edited within 24 hours';
  END IF;

  IF NEW.body IS DISTINCT FROM OLD.body THEN
    NEW.edited_at := now();
  ELSE
    -- The edited marker is controlled by this trigger, not by the client.
    NEW.edited_at := OLD.edited_at;
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION private.guard_post_edit() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS guard_post_edit ON public.posts;
CREATE TRIGGER guard_post_edit
  BEFORE UPDATE OF body, edited_at ON public.posts
  FOR EACH ROW EXECUTE FUNCTION private.guard_post_edit();
