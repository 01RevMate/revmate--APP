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
--  * Right before each removal (media_cleanup_confirm, under a per-member
--    lock) the file is checked again: if anything in the database still
--    links to it, in any form (public, signed, raw path, percent-encoded),
--    it is kept (kept_shared). Every text/array/JSON column whose name looks
--    like a link is checked, backups included. A link that can't be read
--    keeps the whole batch (needs_review): fail closed.
--  * From that moment a guard on the media tables refuses any new link to
--    the file, under the same lock, so a link can't slip in between the
--    check and the removal.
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
    -- working = claimed; removing = confirmed under the member's lock right
    -- before the Storage API call (new links to it are refused from then on);
    -- needs_review = a link nearby couldn't be read, so the file is kept.
    CHECK (status IN ('pending', 'working', 'removing', 'done', 'gone', 'kept_shared',
      'not_owned', 'needs_review', 'failed')),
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
CREATE INDEX IF NOT EXISTS media_cleanup_items_removing ON private.media_cleanup_items (id)
  WHERE status = 'removing';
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

-- Percent-decode a stored link; NULL if it can't be decoded (bad escape or
-- not UTF-8). Callers treat NULL as "can't tell" and keep the file.
CREATE OR REPLACE FUNCTION private.media_url_decode(p text) RETURNS text
LANGUAGE plpgsql IMMUTABLE SET search_path = '' AS $fn$
DECLARE out text;
BEGIN
  IF p IS NULL OR strpos(p, '%') = 0 THEN RETURN p; END IF;
  IF p ~ '%([^0-9A-Fa-f]|[0-9A-Fa-f][^0-9A-Fa-f]|[0-9A-Fa-f]?$)' THEN RETURN NULL; END IF;
  SELECT convert_from(string_agg(
           CASE WHEN m[1] IS NOT NULL THEN decode(m[1], 'hex') ELSE convert_to(m[2], 'UTF8') END,
           ''::bytea ORDER BY n), 'UTF8')
  INTO out
  FROM regexp_matches(p, '%([0-9A-Fa-f]{2})|([^%]+)', 'g') WITH ORDINALITY AS x(m, n);
  RETURN out;
EXCEPTION WHEN OTHERS THEN
  RETURN NULL;
END; $fn$;

-- Every column checked for links: the known media columns above, plus any
-- other text/array/JSON column in a public table whose name looks like it
-- could hold a link or file (backups included, read only). Over-checking only
-- keeps more files; it never removes more.
CREATE OR REPLACE FUNCTION private.media_reference_targets()
RETURNS TABLE (tbl text, col text, known boolean)
LANGUAGE sql STABLE SET search_path = '' AS $fn$
  WITH known AS (
    SELECT a[k][1] AS t, a[k][2] AS c
    FROM (SELECT private.media_reference_columns() AS a) s, generate_subscripts(s.a, 1) AS k
  )
  SELECT c.relname::text, att.attname::text, bool_or(kn.t IS NOT NULL)
  FROM pg_catalog.pg_class c
  JOIN pg_catalog.pg_namespace n ON n.oid = c.relnamespace AND n.nspname = 'public'
  JOIN pg_catalog.pg_attribute att ON att.attrelid = c.oid AND att.attnum > 0 AND NOT att.attisdropped
  LEFT JOIN known kn ON kn.t = c.relname AND kn.c = att.attname
  WHERE c.relkind IN ('r', 'p')
    AND att.atttypid IN ('text'::regtype, 'varchar'::regtype, 'text[]'::regtype,
                         'varchar[]'::regtype, 'jsonb'::regtype, 'json'::regtype)
    AND (kn.t IS NOT NULL
      OR att.attname ~* '(url|photo|image|media|avatar|cover|logo|icon|path|thumb|video|file|attachment)')
  GROUP BY c.relname, att.attname
$fn$;

-- For a batch of storage paths: is any still linked from the database?
--  'in_use'  some value contains the file's name (raw or percent-decoded) —
--            covers public, signed (?token=), raw-path and encoded links;
--  'unknown' a value that can't be decoded sits in a known media column, or
--            mentions storage, a supported bucket or the member's id — we
--            can't tell what it points at, so nothing in the batch is removed;
--  'unused'  otherwise.
-- File names are random (<member id>/<uuid>.<ext>), so matching on the name
-- alone is precise; a collision only keeps a file.
CREATE OR REPLACE FUNCTION private.media_usage(p_paths text[])
RETURNS TABLE (path text, verdict text)
LANGUAGE plpgsql STABLE SET search_path = '' AS $fn$
DECLARE
  t record;
  bases text[];
  uids text[];
  hit text[];
  odd boolean;
  hits text[] := '{}';
  unknown boolean := false;
  k integer;
BEGIN
  IF coalesce(cardinality(p_paths), 0) = 0 THEN RETURN; END IF;
  SELECT array_agg(regexp_replace(x, '^.*/', '') ORDER BY o),
         array_agg(DISTINCT split_part(x, '/', 1))
  INTO bases, uids
  FROM unnest(p_paths) WITH ORDINALITY AS u(x, o);

  FOR t IN SELECT * FROM private.media_reference_targets() LOOP
    EXECUTE format($q$
      WITH d AS (
        SELECT v.raw, CASE WHEN strpos(v.raw, '%%') > 0 THEN private.media_url_decode(v.raw) ELSE v.raw END AS dec
        FROM (SELECT %2$I::text AS raw FROM public.%1$I WHERE %2$I IS NOT NULL) v
      )
      SELECT
        (SELECT coalesce(array_agg(DISTINCT b.base), '{}') FROM unnest($1::text[]) AS b(base)
          WHERE EXISTS (SELECT 1 FROM d WHERE strpos(lower(d.raw), lower(b.base)) > 0
                                          OR strpos(lower(coalesce(d.dec, '')), lower(b.base)) > 0)),
        EXISTS (SELECT 1 FROM d WHERE d.dec IS NULL AND (
          $2 OR d.raw ~* '/storage/|post-images|user-media|group-images|message-images'
          OR EXISTS (SELECT 1 FROM unnest($3::text[]) AS m(uid) WHERE strpos(lower(d.raw), lower(m.uid)) > 0)))
    $q$, t.tbl, t.col)
    INTO hit, odd USING bases, t.known, uids;
    hits := hits || hit;
    unknown := unknown OR coalesce(odd, false);
  END LOOP;

  FOR k IN 1 .. cardinality(p_paths) LOOP
    path := p_paths[k];
    verdict := CASE WHEN unknown THEN 'unknown' WHEN bases[k] = ANY (hits) THEN 'in_use' ELSE 'unused' END;
    RETURN NEXT;
  END LOOP;
END; $fn$;

-- Kept for callers and tests: true unless the file is definitely unused.
CREATE OR REPLACE FUNCTION private.media_in_use(p_path text) RETURNS boolean
LANGUAGE sql STABLE SET search_path = '' AS $fn$
  SELECT verdict <> 'unused' FROM private.media_usage(ARRAY[p_path])
$fn$;

-- One lock per id (member folder or file name): the confirm step holds it
-- exclusively while it re-checks; any write that adds a link mentioning that
-- id holds it shared. So a link is either committed before the re-check (file kept) or
-- refused after it (file is being removed) — never missed.
CREATE OR REPLACE FUNCTION private.media_lock_key(p_uid text) RETURNS bigint
LANGUAGE sql IMMUTABLE SET search_path = '' AS $fn$
  SELECT hashtextextended('media_cleanup:' || lower(p_uid), 0)
$fn$;

-- The ids in a path or link, lower-case and sorted: the member's folder and,
-- for normal uploads, the file's own random name. Locks are taken on each, so
-- a link that names only the file is caught as well as a full URL.
CREATE OR REPLACE FUNCTION private.media_uuids(p text) RETURNS text[]
LANGUAGE sql IMMUTABLE SET search_path = '' AS $fn$
  SELECT coalesce(array_agg(DISTINCT lower(m[1]) ORDER BY lower(m[1])), '{}')
  FROM regexp_matches(coalesce(p, ''),
    '([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12})', 'g') AS m
$fn$;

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
        WHEN bool_or(i.status IN ('pending', 'working', 'removing')) THEN 'pending'
        WHEN bool_or(i.status = 'failed') THEN 'failed'
        WHEN j2.over_limit OR bool_or(i.status = 'needs_review') THEN 'needs_review'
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

-- Worker: take up to 100 due files. Each is checked first; only files still
-- owned and unused are handed out, leased for 10 minutes. This is NOT the
-- final check: media_cleanup_confirm runs again right before removal.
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
       OR (i.status IN ('working', 'removing') AND i.lease_until < now())
    ORDER BY i.id
    LIMIT least(greatest(coalesce(p_limit, 50), 1), 100)
    FOR UPDATE OF i SKIP LOCKED
  LOOP
    jobs := jobs || r.job_id;
    verdict := private.media_owned_by(r.bucket, r.path, r.user_id);
    IF verdict = 'owned' THEN
      verdict := CASE (SELECT u.verdict FROM private.media_usage(ARRAY[r.path]) u)
        WHEN 'unused' THEN 'owned' WHEN 'in_use' THEN 'kept_shared' ELSE 'needs_review' END;
    END IF;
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

-- Worker: call right before the Storage API remove, with the files it holds.
-- Under each member's lock, every file is checked again — still in storage,
-- still uploaded by them into their own folder, nothing in the database
-- linking to it, no unreadable link nearby. Only files that pass come back
-- (status 'removing', lease 15 minutes); from this moment the link guard
-- refuses any new link to them. Anything else is settled here and must not
-- be removed. A lease that ran out or was re-claimed returns nothing.
CREATE OR REPLACE FUNCTION public.media_cleanup_confirm(p_items jsonb)
RETURNS TABLE (item_id bigint, lease uuid)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $fn$
DECLARE
  r record;
  u record;
  verdict text;
  held jsonb;
  paths text[];
  jobs bigint[] := '{}';
BEGIN
  -- The files this worker really holds: {"<id>": "<lease>"}.
  SELECT coalesce(jsonb_object_agg(i.id::text, i.lease_token::text), '{}'),
         coalesce(array_agg(i.path ORDER BY i.id), '{}')
  INTO held, paths
  FROM (
    SELECT DISTINCT (e->>'id')::bigint AS id, (e->>'lease')::uuid AS lease
    FROM jsonb_array_elements(CASE WHEN jsonb_typeof(p_items) = 'array' THEN p_items ELSE '[]' END) e
    WHERE (e->>'id') ~ '^[0-9]{1,18}$'
      AND (e->>'lease') ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    LIMIT 100
  ) x
  JOIN private.media_cleanup_items i ON i.id = x.id AND i.lease_token = x.lease
  WHERE i.status = 'working' AND i.lease_until > now();
  IF held = '{}' THEN RETURN; END IF;

  -- Locks on the member's id and each file's own id, in a fixed order so two
  -- workers (or a worker and a writer) can't deadlock.
  FOR u IN
    SELECT DISTINCT k FROM (
      SELECT j.user_id::text AS k FROM private.media_cleanup_items i
      JOIN private.media_cleanup_jobs j ON j.id = i.job_id
      WHERE i.id::text IN (SELECT jsonb_object_keys(held))
      UNION ALL
      SELECT unnest(private.media_uuids(p)) FROM unnest(paths) AS p
    ) x ORDER BY k
  LOOP
    PERFORM pg_advisory_xact_lock(private.media_lock_key(u.k));
  END LOOP;

  -- Everything below reads after the locks, so it sees every link committed
  -- before them; later links are refused by the guard.
  FOR r IN
    SELECT i.id, i.job_id, i.bucket, i.path, i.lease_token, j.user_id, uv.verdict AS usage
    FROM private.media_cleanup_items i
    JOIN private.media_cleanup_jobs j ON j.id = i.job_id
    LEFT JOIN private.media_usage(paths) uv ON uv.path = i.path
    WHERE i.id::text IN (SELECT jsonb_object_keys(held))
      AND i.status = 'working' AND i.lease_until > now()
      AND i.lease_token::text = held ->> i.id::text
    ORDER BY i.id
    FOR UPDATE OF i
  LOOP
    jobs := jobs || r.job_id;
    verdict := private.media_owned_by(r.bucket, r.path, r.user_id);
    IF verdict = 'owned' THEN
      verdict := CASE r.usage WHEN 'unused' THEN 'owned' WHEN 'in_use' THEN 'kept_shared' ELSE 'needs_review' END;
    END IF;
    IF verdict = 'owned' THEN
      -- Longer than any edge function can run, so the lease can't run out
      -- (and be re-claimed) while that worker is still removing.
      UPDATE private.media_cleanup_items SET status = 'removing',
        lease_until = now() + interval '15 minutes', updated_at = now()
      WHERE id = r.id;
      item_id := r.id; lease := r.lease_token;
      RETURN NEXT;
    ELSE
      UPDATE private.media_cleanup_items SET status = verdict, lease_until = NULL, lease_token = NULL,
        updated_at = now()
      WHERE id = r.id;
    END IF;
  END LOOP;
  IF cardinality(jobs) > 0 THEN PERFORM private.media_cleanup_refresh(jobs); END IF;
END; $fn$;

-- Link guard (a trigger on the tables that store media links). When a write
-- adds or changes a link, it takes the cleanup lock (shared) for every id in
-- it and refuses the write if the link names a file that is being removed. Rows whose links didn't change are never
-- checked, so likes, counts and edits elsewhere are unaffected.
CREATE OR REPLACE FUNCTION private.media_ref_guard() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $fn$
DECLARE
  col text;
  v text;
  dec text;
  ids text[];
  k text;
  newj jsonb := to_jsonb(NEW);
  oldj jsonb := CASE WHEN TG_OP = 'UPDATE' THEN to_jsonb(OLD) END;
BEGIN
  FOREACH col IN ARRAY TG_ARGV LOOP
    v := newj ->> col;
    IF v IS NULL OR (oldj ->> col) IS NOT DISTINCT FROM v THEN CONTINUE; END IF;
    dec := coalesce(private.media_url_decode(v), v);
    ids := private.media_uuids(v || ' ' || dec);
    IF cardinality(ids) = 0 THEN CONTINUE; END IF;
    FOREACH k IN ARRAY ids LOOP
      PERFORM pg_advisory_xact_lock_shared(private.media_lock_key(k));
    END LOOP;
    IF EXISTS (
      SELECT 1 FROM private.media_cleanup_items i
      WHERE i.status = 'removing'
        AND (strpos(lower(v), lower(regexp_replace(i.path, '^.*/', ''))) > 0
          OR strpos(lower(dec), lower(regexp_replace(i.path, '^.*/', ''))) > 0)
    ) THEN
      RAISE EXCEPTION 'MEDIA_REMOVED: That photo or video has been removed.' USING ERRCODE = 'P0001';
    END IF;
  END LOOP;
  RETURN NEW;
END; $fn$;
REVOKE ALL ON FUNCTION private.media_ref_guard() FROM PUBLIC, anon, authenticated;

-- Put the guard on every table in the known media list that exists here.
DO $guard$
DECLARE t record;
BEGIN
  FOR t IN
    SELECT k.tbl, array_agg(k.col ORDER BY k.col) AS cols
    FROM (SELECT a[n][1] AS tbl, a[n][2] AS col
          FROM (SELECT private.media_reference_columns() AS a) s, generate_subscripts(s.a, 1) AS n) k
    WHERE EXISTS (SELECT 1 FROM pg_catalog.pg_attribute att
                  WHERE att.attrelid = to_regclass('public.' || quote_ident(k.tbl))
                    AND att.attname = k.col AND NOT att.attisdropped)
    GROUP BY k.tbl
  LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS media_ref_guard ON public.%I', t.tbl);
    EXECUTE format('CREATE TRIGGER media_ref_guard BEFORE INSERT OR UPDATE ON public.%I
      FOR EACH ROW EXECUTE FUNCTION private.media_ref_guard(%s)', t.tbl,
      (SELECT string_agg(quote_literal(c), ', ') FROM unnest(t.cols) AS c));
  END LOOP;
END $guard$;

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
    WHERE i.status IN ('working', 'removing') AND i.lease_token = one.lease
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
REVOKE ALL ON FUNCTION public.media_cleanup_confirm(jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.media_cleanup_confirm(jsonb) TO service_role;
GRANT EXECUTE ON FUNCTION public.media_cleanup_report(jsonb, jsonb) TO service_role;
REVOKE ALL ON FUNCTION public.admin_media_cleanup_status() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.admin_retry_media_cleanup() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_media_cleanup_status() TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_retry_media_cleanup() TO authenticated;
REVOKE ALL ON FUNCTION private.media_cleanup_error_code(text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.media_cleanup_buckets(), private.media_reference_columns(),
  private.media_in_use(text), private.media_owned_by(text, text, uuid),
  private.media_url_decode(text), private.media_reference_targets(),
  private.media_usage(text[]), private.media_lock_key(text), private.media_uuids(text),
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
