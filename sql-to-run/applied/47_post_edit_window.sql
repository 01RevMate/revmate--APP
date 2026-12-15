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
  -- A member cannot reset the publish time to reopen the editing window.
  -- Backend maintenance with no member JWT can still correct timestamps.
  IF (SELECT auth.uid()) IS NOT NULL
    AND NEW.created_at IS DISTINCT FROM OLD.created_at THEN
    RAISE EXCEPTION 'Post publish time cannot be changed';
  END IF;

  -- After 24 hours, member-facing content is fixed. Moderation, counters and
  -- fault-resolution fields deliberately keep their existing behaviour.
  IF OLD.created_at <= now() - interval '24 hours'
    AND (
      NEW.body IS DISTINCT FROM OLD.body
      OR NEW.edited_at IS DISTINCT FROM OLD.edited_at
      OR NEW.car_id IS DISTINCT FROM OLD.car_id
      OR NEW.posted_as_garage_car_id IS DISTINCT FROM OLD.posted_as_garage_car_id
      OR NEW.category IS DISTINCT FROM OLD.category
      OR NEW.group_id IS DISTINCT FROM OLD.group_id
      OR NEW.audience IS DISTINCT FROM OLD.audience
      OR NEW.listing_id IS DISTINCT FROM OLD.listing_id
      OR NEW.repost_of_id IS DISTINCT FROM OLD.repost_of_id
      OR NEW.spotted_garage_car_id IS DISTINCT FROM OLD.spotted_garage_car_id
      OR NEW.issue_system IS DISTINCT FROM OLD.issue_system
      OR NEW.has_poll IS DISTINCT FROM OLD.has_poll
      OR NEW.tagged_make IS DISTINCT FROM OLD.tagged_make
      OR NEW.tagged_model IS DISTINCT FROM OLD.tagged_model
      OR NEW.tagged_engine IS DISTINCT FROM OLD.tagged_engine
      OR NEW.tagged_year IS DISTINCT FROM OLD.tagged_year
    ) THEN
    RAISE EXCEPTION 'Posts can only be edited within 24 hours';
  END IF;

  -- Updates that do not touch the post text or its edited marker keep their
  -- existing behaviour, including group moderation and fault resolution.
  IF NEW.body IS NOT DISTINCT FROM OLD.body
    AND NEW.edited_at IS NOT DISTINCT FROM OLD.edited_at THEN
    RETURN NEW;
  END IF;

  IF (SELECT auth.uid()) IS DISTINCT FROM OLD.user_id THEN
    RAISE EXCEPTION 'Only the post author can edit this post';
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
  BEFORE UPDATE ON public.posts
  FOR EACH ROW EXECUTE FUNCTION private.guard_post_edit();
