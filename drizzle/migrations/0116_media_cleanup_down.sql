-- Rollback for 0116: account deletion goes back exactly to 0040 (no file
-- listing), then the queue and its functions are removed. The queue's rows
-- are dropped too, so check admin_media_cleanup_status() shows nothing
-- pending first. Storage files are never touched by this. Re-runnable.

CREATE OR REPLACE FUNCTION private.delete_account(uid uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  g record;
  heir uuid;
  other_admin uuid;
BEGIN
  PERFORM set_config('revmate.counter_update', 'on', true);

  -- Groups they own pass to their most senior member, or go if empty.
  FOR g IN SELECT id FROM public.community_groups WHERE owner_id = uid LOOP
    SELECT user_id INTO heir FROM public.group_members
    WHERE group_id = g.id AND user_id <> uid AND status = 'approved'
    ORDER BY CASE role WHEN 'admin' THEN 1 WHEN 'moderator' THEN 2 ELSE 3 END, requested_at
    LIMIT 1;
    IF heir IS NULL THEN
      DELETE FROM public.community_groups WHERE id = g.id;
    ELSE
      UPDATE public.community_groups SET owner_id = heir WHERE id = g.id;
      UPDATE public.group_members SET role = 'owner' WHERE group_id = g.id AND user_id = heir;
    END IF;
  END LOOP;

  -- Protected terms an admin added stay, credited to another admin.
  IF EXISTS (SELECT 1 FROM public.protected_post_terms WHERE created_by = uid) THEN
    SELECT user_id INTO other_admin FROM public.profiles
    WHERE role = 'admin' AND user_id <> uid ORDER BY created_at LIMIT 1;
    IF other_admin IS NULL THEN
      RAISE EXCEPTION 'Make someone else an admin before deleting the last admin account';
    END IF;
    UPDATE public.protected_post_terms SET created_by = other_admin WHERE created_by = uid;
  END IF;

  -- These older tables aren't linked to profiles, so clear them directly.
  DELETE FROM public.answers WHERE user_id = uid;
  DELETE FROM public.questions WHERE user_id = uid;
  DELETE FROM public.listings WHERE user_id = uid;
  DELETE FROM public.saved_cars WHERE user_id = uid;

  DELETE FROM public.profiles WHERE user_id = uid;
  DELETE FROM auth.users WHERE id = uid;
END; $$;
REVOKE ALL ON FUNCTION private.delete_account(uuid) FROM PUBLIC, anon, authenticated;

-- The link guard first (its tables may be gone already; that's fine).
DO $unguard$
DECLARE t record;
BEGIN
  FOR t IN SELECT c.relname FROM pg_catalog.pg_trigger tg
    JOIN pg_catalog.pg_class c ON c.oid = tg.tgrelid
    JOIN pg_catalog.pg_namespace n ON n.oid = c.relnamespace AND n.nspname = 'public'
    WHERE tg.tgname = 'media_ref_guard'
  LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS media_ref_guard ON public.%I', t.relname);
  END LOOP;
END $unguard$;
DROP FUNCTION IF EXISTS private.media_ref_guard();
DROP FUNCTION IF EXISTS public.media_cleanup_confirm(jsonb);
DROP FUNCTION IF EXISTS private.media_lock_key(text);
DROP FUNCTION IF EXISTS private.media_uuids(text);
DROP FUNCTION IF EXISTS private.media_usage(text[]);
DROP FUNCTION IF EXISTS private.media_reference_targets();
DROP FUNCTION IF EXISTS private.media_url_decode(text);
DROP FUNCTION IF EXISTS public.admin_retry_media_cleanup();
DROP FUNCTION IF EXISTS public.admin_media_cleanup_status();
DROP FUNCTION IF EXISTS public.media_cleanup_report(jsonb, jsonb);
DROP FUNCTION IF EXISTS public.media_cleanup_report(bigint[], jsonb);
DROP FUNCTION IF EXISTS private.media_cleanup_error_code(text);
DROP FUNCTION IF EXISTS public.media_cleanup_claim(integer);
DROP FUNCTION IF EXISTS private.queue_media_cleanup(uuid);
DROP FUNCTION IF EXISTS private.media_cleanup_refresh(bigint[]);
DROP FUNCTION IF EXISTS private.media_owned_by(text, text, uuid);
DROP FUNCTION IF EXISTS private.media_in_use(text);
DROP FUNCTION IF EXISTS private.media_reference_columns();
DROP FUNCTION IF EXISTS private.media_cleanup_buckets();
DROP TABLE IF EXISTS private.media_cleanup_items;
DROP TABLE IF EXISTS private.media_cleanup_jobs;
