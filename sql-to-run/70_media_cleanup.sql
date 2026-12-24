-- 0116: Remove a deleted member's own photos and videos from storage.
--
-- Before: deleting an account removed their rows and sign-in, but the files
-- they uploaded stayed in storage. Supabase doesn't allow deleting storage
-- files with SQL, so this adds a durable queue the database fills and a
-- server worker (edge function media-cleanup, admin-run) empties through the
-- Storage API.
--
-- Safety rules, all checked in the database, not by the worker:
--  * Only files in the supported buckets, whose storage record says the
--    deleted member uploaded them (owner_id/owner, set by Supabase from the
--    uploader's sign-in) AND that sit in their own folder. Path alone is
--    never enough.
--  * Right before each removal the file is checked again: if anything still
--    in the database points at it (a group passed to another member, a
--    shared post, an advert…) it is kept, marked kept_shared.
--  * A file is only marked done once its storage record is really gone.
--    Failures retry with growing waits (6 tries), then show as failed.
--    A job is only "done" when every file is done, gone or kept; partial
--    failure shows as failed, never as finished.
--  * At most 5,000 files per account are queued; more marks the job
--    needs_review instead of done.
--  * The queue has no link to the sign-in record, so it survives the
--    account deletion. It holds bucket + file path only, no names or emails.
--  * Worker functions run with the service key only; admins see counts and
--    error text, never paths or who the account was.
--
-- Additive and re-runnable. Rollback: 0116_media_cleanup_down.sql

CREATE TABLE IF NOT EXISTS private.media_cleanup_jobs (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id uuid NOT NULL UNIQUE,
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'done', 'failed', 'needs_review')),
  item_total integer NOT NULL DEFAULT 0,
  over_limit boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  finished_at timestamptz
);

CREATE TABLE IF NOT EXISTS private.media_cleanup_items (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  job_id bigint NOT NULL REFERENCES private.media_cleanup_jobs (id) ON DELETE CASCADE,
  bucket text NOT NULL CHECK (bucket IN ('post-images', 'user-media', 'group-images', 'message-images')),
  path text NOT NULL CHECK (length(path) BETWEEN 3 AND 1024),
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'working', 'done', 'gone', 'kept_shared', 'not_owned', 'failed')),
  attempts integer NOT NULL DEFAULT 0,
  next_attempt_at timestamptz NOT NULL DEFAULT now(),
  lease_until timestamptz,
  -- Changes on every claim: a worker can only report on files it still holds.
  lease_token uuid,
  -- A fixed code only (see media_cleanup_error_code), never raw storage text.
  last_error text CHECK (last_error IS NULL OR last_error IN
    ('not_removed', 'still_present', 'storage_error', 'unsupported_bucket', 'timeout')),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (bucket, path)
);
CREATE INDEX IF NOT EXISTS media_cleanup_items_due
  ON private.media_cleanup_items (status, next_attempt_at);
CREATE INDEX IF NOT EXISTS media_cleanup_items_job ON private.media_cleanup_items (job_id);
REVOKE ALL ON private.media_cleanup_jobs, private.media_cleanup_items FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION private.media_cleanup_buckets() RETURNS text[]
LANGUAGE sql IMMUTABLE SET search_path = '' AS $fn$
  SELECT ARRAY['post-images', 'user-media', 'group-images', 'message-images']
$fn$;

-- Every column that can point at an uploaded file. A new media column must be
-- added here (tests/media-cleanup.test.ts checks the app's tables against it).
CREATE OR REPLACE FUNCTION private.media_reference_columns() RETURNS text[][]
LANGUAGE sql IMMUTABLE SET search_path = '' AS $fn$
  SELECT ARRAY[
    ['ad_campaigns', 'image_url'], ['affiliate_deals', 'image_url'],
    ['announcements', 'image_url'], ['business_photos', 'url'],
    ['businesses', 'logo_url'], ['car_meets', 'cover_url'],
    ['community_groups', 'cover_url'], ['community_groups', 'icon_url'],
    ['garage_car_photos', 'photo_url'], ['garage_cars', 'photo_url'],
    ['listings', 'photos'], ['marketplace_partners', 'image_url'],
    ['messages', 'image_path'], ['news_posts', 'media'],
    ['post_images', 'image_url'], ['post_poll_options', 'image_url'],
    ['posts', 'image_url'], ['profiles', 'avatar_url'],
    ['profiles', 'cover_photo_url'], ['shop_products', 'image_url'],
    ['shops', 'logo_url'], ['store_products', 'images'],
    ['stories', 'media_url'], ['swap_deals', 'offered_photo'],
    ['swap_proposals', 'offered_photo_url']
  ]
$fn$;

-- True if any row still points at this file (whole path, any form of link).
CREATE OR REPLACE FUNCTION private.media_in_use(p_path text) RETURNS boolean
LANGUAGE plpgsql STABLE SET search_path = '' AS $fn$
DECLARE
  ref text[];
  hit boolean;
BEGIN
  FOREACH ref SLICE 1 IN ARRAY private.media_reference_columns() LOOP
    IF EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = ref[1] AND column_name = ref[2]
    ) THEN
      EXECUTE format('SELECT EXISTS (SELECT 1 FROM public.%I WHERE strpos(%I::text, $1) > 0)', ref[1], ref[2])
        INTO hit USING p_path;
      IF hit THEN RETURN true; END IF;
    END IF;
  END LOOP;
  RETURN false;
END; $fn$;

-- Is this storage file still there, and did this member upload it into their own folder?
CREATE OR REPLACE FUNCTION private.media_owned_by(p_bucket text, p_path text, p_uid uuid) RETURNS text
LANGUAGE sql STABLE SET search_path = '' AS $fn$
  SELECT CASE
    WHEN NOT p_bucket = ANY (private.media_cleanup_buckets()) THEN 'not_owned'
    WHEN NOT EXISTS (SELECT 1 FROM storage.objects o WHERE o.bucket_id = p_bucket AND o.name = p_path) THEN 'gone'
    WHEN EXISTS (
      SELECT 1 FROM storage.objects o
      WHERE o.bucket_id = p_bucket AND o.name = p_path
        AND coalesce(o.owner_id, o.owner::text) = p_uid::text
        AND split_part(o.name, '/', 1) = p_uid::text
    ) THEN 'owned'
    ELSE 'not_owned'
  END
$fn$;

CREATE OR REPLACE FUNCTION private.media_cleanup_refresh(p_job_ids bigint[]) RETURNS void
LANGUAGE sql SET search_path = '' AS $fn$
  UPDATE private.media_cleanup_jobs j SET
    status = s.next_status,
    finished_at = CASE WHEN s.next_status = 'pending' THEN NULL ELSE coalesce(j.finished_at, now()) END
  FROM (
    SELECT j2.id,
      CASE
        WHEN bool_or(i.status IN ('pending', 'working')) THEN 'pending'
        WHEN bool_or(i.status = 'failed') THEN 'failed'
        WHEN j2.over_limit THEN 'needs_review'
        ELSE 'done'
      END AS next_status
    FROM private.media_cleanup_jobs j2
    LEFT JOIN private.media_cleanup_items i ON i.job_id = j2.id
    WHERE j2.id = ANY (p_job_ids)
    GROUP BY j2.id, j2.over_limit
  ) s
  WHERE j.id = s.id
$fn$;

CREATE OR REPLACE FUNCTION private.queue_media_cleanup(uid uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $fn$
DECLARE
  jid bigint;
  found integer;
BEGIN
  INSERT INTO private.media_cleanup_jobs (user_id) VALUES (uid)
  ON CONFLICT (user_id) DO UPDATE SET user_id = EXCLUDED.user_id
  RETURNING id INTO jid;

  SELECT count(*) INTO found FROM storage.objects o
  WHERE o.bucket_id = ANY (private.media_cleanup_buckets())
    AND coalesce(o.owner_id, o.owner::text) = uid::text
    AND split_part(o.name, '/', 1) = uid::text;

  INSERT INTO private.media_cleanup_items (job_id, bucket, path)
  SELECT jid, o.bucket_id, o.name FROM storage.objects o
  WHERE o.bucket_id = ANY (private.media_cleanup_buckets())
    AND coalesce(o.owner_id, o.owner::text) = uid::text
    AND split_part(o.name, '/', 1) = uid::text
    AND length(o.name) BETWEEN 3 AND 1024
  ORDER BY o.name
  LIMIT 5000
  ON CONFLICT (bucket, path) DO NOTHING;

  UPDATE private.media_cleanup_jobs SET
    item_total = (SELECT count(*) FROM private.media_cleanup_items WHERE job_id = jid),
    over_limit = over_limit OR found > 5000
  WHERE id = jid;
  PERFORM private.media_cleanup_refresh(ARRAY[jid]);
END; $fn$;
REVOKE ALL ON FUNCTION private.queue_media_cleanup(uuid) FROM PUBLIC, anon, authenticated;

-- Worker: take up to 100 due files. Each is re-checked first; only files
-- still owned and unused are handed out, leased for 10 minutes.
CREATE OR REPLACE FUNCTION public.media_cleanup_claim(p_limit integer DEFAULT 50)
RETURNS TABLE (item_id bigint, bucket text, path text, lease uuid)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $fn$
DECLARE
  r record;
  verdict text;
  token uuid;
  jobs bigint[] := '{}';
BEGIN
  FOR r IN
    SELECT i.id, i.job_id, i.bucket, i.path, j.user_id
    FROM private.media_cleanup_items i
    JOIN private.media_cleanup_jobs j ON j.id = i.job_id
    WHERE (i.status = 'pending' AND i.next_attempt_at <= now())
       OR (i.status = 'working' AND i.lease_until < now())
    ORDER BY i.id
    LIMIT least(greatest(coalesce(p_limit, 50), 1), 100)
    FOR UPDATE OF i SKIP LOCKED
  LOOP
    jobs := jobs || r.job_id;
    verdict := private.media_owned_by(r.bucket, r.path, r.user_id);
    IF verdict = 'owned' AND private.media_in_use(r.path) THEN verdict := 'kept_shared'; END IF;
    IF verdict = 'owned' THEN
      token := gen_random_uuid();
      UPDATE private.media_cleanup_items SET status = 'working', attempts = attempts + 1,
        lease_until = now() + interval '10 minutes', lease_token = token, updated_at = now()
      WHERE id = r.id;
      item_id := r.id; bucket := r.bucket; path := r.path; lease := token;
      RETURN NEXT;
    ELSE
      UPDATE private.media_cleanup_items SET status = verdict, lease_until = NULL, lease_token = NULL,
        updated_at = now()
      WHERE id = r.id;
    END IF;
  END LOOP;
  IF cardinality(jobs) > 0 THEN PERFORM private.media_cleanup_refresh(jobs); END IF;
END; $fn$;

-- Fixed error codes only: raw storage messages can contain paths or ids,
-- so anything unrecognised is stored as 'storage_error'.
CREATE OR REPLACE FUNCTION private.media_cleanup_error_code(p_code text) RETURNS text
LANGUAGE sql IMMUTABLE SET search_path = '' AS $fn$
  SELECT CASE WHEN p_code IN ('not_removed', 'still_present', 'storage_error', 'unsupported_bucket', 'timeout')
    THEN p_code ELSE 'storage_error' END;
$fn$;

-- Worker: say which files the Storage API removed and which failed, each with
-- the lease it was handed. Reports for a lease that was since re-claimed (or
-- already reported) are ignored. "Removed" only counts if the storage record
-- is really gone; otherwise it's a failure.
CREATE OR REPLACE FUNCTION public.media_cleanup_report(p_removed jsonb, p_failed jsonb DEFAULT '[]')
RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $fn$
DECLARE
  r record;
  err text;
  n integer := 0;
  jobs bigint[] := '{}';
BEGIN
  FOR r IN
    WITH said AS (
      SELECT (e->>'id')::bigint AS id, (e->>'lease')::uuid AS lease, NULL::text AS code
      FROM jsonb_array_elements(CASE WHEN jsonb_typeof(p_removed) = 'array' THEN p_removed ELSE '[]' END) e
      WHERE (e->>'id') ~ '^[0-9]{1,18}$'
        AND (e->>'lease') ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      UNION ALL
      SELECT (e->>'id')::bigint, (e->>'lease')::uuid, private.media_cleanup_error_code(e->>'code')
      FROM jsonb_array_elements(CASE WHEN jsonb_typeof(p_failed) = 'array' THEN p_failed ELSE '[]' END) e
      WHERE (e->>'id') ~ '^[0-9]{1,18}$'
        AND (e->>'lease') ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    ), one AS (
      -- If an id is sent as both removed and failed, the failure wins.
      SELECT DISTINCT ON (id) id, lease, code FROM said ORDER BY id, code NULLS LAST
    )
    SELECT i.id, i.job_id, i.bucket, i.path, i.attempts, one.code
    FROM one JOIN private.media_cleanup_items i ON i.id = one.id
    WHERE i.status = 'working' AND i.lease_token = one.lease
    ORDER BY i.id
    FOR UPDATE OF i
  LOOP
    n := n + 1;
    jobs := jobs || r.job_id;
    err := r.code;
    IF err IS NULL THEN
      IF NOT EXISTS (SELECT 1 FROM storage.objects o WHERE o.bucket_id = r.bucket AND o.name = r.path) THEN
        UPDATE private.media_cleanup_items SET status = 'done', lease_until = NULL, lease_token = NULL,
          last_error = NULL, updated_at = now() WHERE id = r.id;
        CONTINUE;
      END IF;
      err := 'still_present';
    END IF;
    UPDATE private.media_cleanup_items SET
      status = CASE WHEN r.attempts >= 6 THEN 'failed' ELSE 'pending' END,
      next_attempt_at = now() + least(interval '1 minute' * power(2, r.attempts), interval '6 hours'),
      lease_until = NULL, lease_token = NULL, last_error = err, updated_at = now()
    WHERE id = r.id;
  END LOOP;
  IF cardinality(jobs) > 0 THEN PERFORM private.media_cleanup_refresh(jobs); END IF;
  RETURN n;
END; $fn$;

-- Admins: counts and recent error codes only (no paths, no account ids).
CREATE OR REPLACE FUNCTION public.admin_media_cleanup_status() RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $fn$
BEGIN
  IF NOT public.is_admin((SELECT auth.uid())) THEN RAISE EXCEPTION 'Admins only'; END IF;
  RETURN jsonb_build_object(
    'jobs', coalesce((SELECT jsonb_object_agg(status, n) FROM (
      SELECT status, count(*) AS n FROM private.media_cleanup_jobs GROUP BY status) s), '{}'),
    'files', coalesce((SELECT jsonb_object_agg(status, n) FROM (
      SELECT status, count(*) AS n FROM private.media_cleanup_items GROUP BY status) s), '{}'),
    'due_now', (SELECT count(*) FROM private.media_cleanup_items
      WHERE (status = 'pending' AND next_attempt_at <= now()) OR (status = 'working' AND lease_until < now())),
    'recent_errors', coalesce((SELECT jsonb_agg(e) FROM (
      SELECT jsonb_build_object('error', last_error, 'files', count(*), 'last', max(updated_at)) AS e
      FROM private.media_cleanup_items WHERE status IN ('failed', 'pending') AND last_error IS NOT NULL
      GROUP BY last_error ORDER BY max(updated_at) DESC LIMIT 5) x), '[]')
  );
END; $fn$;

-- Admins: give failed files another 6 tries.
CREATE OR REPLACE FUNCTION public.admin_retry_media_cleanup() RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $fn$
DECLARE n integer; jobs bigint[];
BEGIN
  IF NOT public.is_admin((SELECT auth.uid())) THEN RAISE EXCEPTION 'Admins only'; END IF;
  WITH u AS (
    UPDATE private.media_cleanup_items SET status = 'pending', attempts = 0, next_attempt_at = now(),
      updated_at = now()
    WHERE status = 'failed' RETURNING job_id
  ) SELECT count(*), array_agg(DISTINCT job_id) INTO n, jobs FROM u;
  IF n > 0 THEN PERFORM private.media_cleanup_refresh(jobs); END IF;
  RETURN n;
END; $fn$;

REVOKE ALL ON FUNCTION public.media_cleanup_claim(integer) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.media_cleanup_report(jsonb, jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.media_cleanup_claim(integer) TO service_role;
GRANT EXECUTE ON FUNCTION public.media_cleanup_report(jsonb, jsonb) TO service_role;
REVOKE ALL ON FUNCTION public.admin_media_cleanup_status() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.admin_retry_media_cleanup() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_media_cleanup_status() TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_retry_media_cleanup() TO authenticated;
REVOKE ALL ON FUNCTION private.media_cleanup_error_code(text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.media_cleanup_buckets(), private.media_reference_columns(),
  private.media_in_use(text), private.media_owned_by(text, text, uuid),
  private.media_cleanup_refresh(bigint[]) FROM PUBLIC, anon, authenticated;

-- Account deletion lists the files first (same function as 0040 plus one line).
CREATE OR REPLACE FUNCTION private.delete_account(uid uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  g record;
  heir uuid;
  other_admin uuid;
BEGIN
  PERFORM set_config('revmate.counter_update', 'on', true);

  -- List their own uploaded files for removal (0116) before any rows go.
  PERFORM private.queue_media_cleanup(uid);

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
