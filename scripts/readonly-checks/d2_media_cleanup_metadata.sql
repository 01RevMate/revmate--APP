-- D2 (SQL step 70, media cleanup) — READ-ONLY production metadata checks.
--
-- Safe to run on live: one READ ONLY transaction that is rolled back, a short
-- statement timeout, catalog reads plus aggregate COUNTS only. It returns no
-- file paths, URLs, user ids, names or emails, and creates/changes nothing.
-- Each check says what result D2 needs; see docs/MEDIA_CLEANUP_PRODUCTION_CHECKS.md.

BEGIN TRANSACTION READ ONLY;
SET LOCAL statement_timeout = '20s';
SET LOCAL lock_timeout = '2s';

-- C1. storage.objects owner columns (types). Needs: owner_id text and/or owner uuid.
SELECT 'C1 storage.objects columns' AS check, column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_schema = 'storage' AND table_name = 'objects'
  AND column_name IN ('owner', 'owner_id', 'bucket_id', 'name')
ORDER BY column_name;

-- C2. Foreign keys from storage.objects to auth.users, and what an auth delete does.
-- Needs: none, or ON DELETE SET NULL only on `owner` while owner_id survives.
-- RESTRICT/NO ACTION would block account deletion; CASCADE would delete rows before queueing.
SELECT 'C2 storage.objects FKs' AS check, c.conname,
  pg_get_constraintdef(c.oid) AS definition,
  CASE c.confdeltype WHEN 'a' THEN 'NO ACTION' WHEN 'r' THEN 'RESTRICT' WHEN 'c' THEN 'CASCADE'
    WHEN 'n' THEN 'SET NULL' WHEN 'd' THEN 'SET DEFAULT' END AS on_delete
FROM pg_constraint c
WHERE c.conrelid = 'storage.objects'::regclass AND c.contype = 'f';

-- C3. Every FK pointing at auth.users and its delete action (what DELETE FROM auth.users triggers).
SELECT 'C3 FKs to auth.users' AS check, c.conrelid::regclass::text AS from_table,
  CASE c.confdeltype WHEN 'a' THEN 'NO ACTION' WHEN 'r' THEN 'RESTRICT' WHEN 'c' THEN 'CASCADE'
    WHEN 'n' THEN 'SET NULL' WHEN 'd' THEN 'SET DEFAULT' END AS on_delete
FROM pg_constraint c
WHERE c.confrelid = 'auth.users'::regclass AND c.contype = 'f'
ORDER BY on_delete, from_table;

-- C4. Triggers on auth.users and storage.objects (names only).
SELECT 'C4 triggers' AS check, tgrelid::regclass::text AS on_table, tgname, tgenabled
FROM pg_trigger
WHERE NOT tgisinternal AND tgrelid IN ('auth.users'::regclass, 'storage.objects'::regclass)
ORDER BY on_table, tgname;

-- C5. Buckets: the four D2 handles must exist; any other bucket is out of scope.
SELECT 'C5 buckets' AS check, b.id AS bucket, b.public,
  b.id IN ('post-images', 'user-media', 'group-images', 'message-images') AS d2_bucket
FROM storage.buckets b ORDER BY b.id;

-- C6. Ownership shape per D2 bucket (counts only). D2 removes a file only if
-- coalesce(owner_id, owner::text) = uid AND the first path folder = uid.
-- Needs: no_owner and folder_mismatch explained; owner_id_vs_owner_differ = 0.
SELECT 'C6 ownership shape' AS check, o.bucket_id,
  count(*) AS objects,
  count(*) FILTER (WHERE o.owner_id IS NULL AND o.owner IS NULL) AS no_owner,
  count(*) FILTER (WHERE o.owner_id IS NULL AND o.owner IS NOT NULL) AS owner_only,
  count(*) FILTER (WHERE o.owner_id IS NOT NULL AND o.owner IS NOT NULL AND o.owner_id <> o.owner::text) AS owner_id_vs_owner_differ,
  count(*) FILTER (WHERE split_part(o.name, '/', 1) <> coalesce(o.owner_id, o.owner::text)) AS folder_mismatch,
  count(*) FILTER (WHERE o.name ~ '[^A-Za-z0-9/._-]') AS names_needing_url_encoding
FROM storage.objects o
WHERE o.bucket_id IN ('post-images', 'user-media', 'group-images', 'message-images')
GROUP BY o.bucket_id ORDER BY o.bucket_id;

-- C7. Candidate media columns in public (name looks like media, text/array/json).
-- Needs: every row here is either in private.media_reference_columns() or explained.
SELECT 'C7 candidate media columns' AS check, c.table_name, c.column_name, c.data_type
FROM information_schema.columns c
JOIN information_schema.tables t ON t.table_schema = c.table_schema AND t.table_name = c.table_name AND t.table_type = 'BASE TABLE'
WHERE c.table_schema = 'public'
  AND c.column_name ~* '(url|photo|image|media|avatar|cover|logo|icon|path|thumb|video|file|attachment)'
  AND c.data_type IN ('text', 'character varying', 'ARRAY', 'jsonb', 'json')
ORDER BY c.table_name, c.column_name;

-- C8. How references are stored, per D2 reference column (counts only).
-- D2's "still in use" test is strpos(value, raw object name). Needs: percent_encoded = 0
-- (or normalisation added), signed = 0, and other_host counted/explained.
SELECT 'C8 reference formats' AS check, ref.t AS table_name, ref.c AS column_name, x.*
FROM (VALUES
  ('ad_campaigns','image_url'),('affiliate_deals','image_url'),('announcements','image_url'),
  ('business_photos','url'),('businesses','logo_url'),('car_meets','cover_url'),
  ('community_groups','cover_url'),('community_groups','icon_url'),('garage_car_photos','photo_url'),
  ('garage_cars','photo_url'),('listings','photos'),('marketplace_partners','image_url'),
  ('messages','image_path'),('news_posts','media'),('post_images','image_url'),
  ('post_poll_options','image_url'),('posts','image_url'),('profiles','avatar_url'),
  ('profiles','cover_photo_url'),('shop_products','image_url'),('shops','logo_url'),
  ('store_products','images'),('stories','media_url'),('swap_deals','offered_photo'),
  ('swap_proposals','offered_photo_url')
) AS ref(t, c)
CROSS JOIN LATERAL (
  SELECT
    EXISTS (SELECT 1 FROM information_schema.columns ic
            WHERE ic.table_schema = 'public' AND ic.table_name = ref.t AND ic.column_name = ref.c) AS column_exists,
    CASE WHEN EXISTS (SELECT 1 FROM information_schema.columns ic
            WHERE ic.table_schema = 'public' AND ic.table_name = ref.t AND ic.column_name = ref.c)
    THEN (xpath('/row/n/text()', query_to_xml(format(
      'SELECT count(*) AS n FROM public.%I WHERE %I IS NOT NULL', ref.t, ref.c), false, true, '')))[1]::text
    END AS non_null,
    CASE WHEN EXISTS (SELECT 1 FROM information_schema.columns ic
            WHERE ic.table_schema = 'public' AND ic.table_name = ref.t AND ic.column_name = ref.c)
    THEN (xpath('/row/n/text()', query_to_xml(format(
      'SELECT count(*) AS n FROM public.%I WHERE %I::text ~ ''%%[0-9A-Fa-f]{2}''', ref.t, ref.c), false, true, '')))[1]::text
    END AS percent_encoded,
    CASE WHEN EXISTS (SELECT 1 FROM information_schema.columns ic
            WHERE ic.table_schema = 'public' AND ic.table_name = ref.t AND ic.column_name = ref.c)
    THEN (xpath('/row/n/text()', query_to_xml(format(
      'SELECT count(*) AS n FROM public.%I WHERE %I::text ~ ''/object/sign/|[?&]token=''', ref.t, ref.c), false, true, '')))[1]::text
    END AS signed,
    CASE WHEN EXISTS (SELECT 1 FROM information_schema.columns ic
            WHERE ic.table_schema = 'public' AND ic.table_name = ref.t AND ic.column_name = ref.c)
    THEN (xpath('/row/n/text()', query_to_xml(format(
      'SELECT count(*) AS n FROM public.%I WHERE %I::text ~ ''/storage/v1/object/public/''', ref.t, ref.c), false, true, '')))[1]::text
    END AS public_url,
    CASE WHEN EXISTS (SELECT 1 FROM information_schema.columns ic
            WHERE ic.table_schema = 'public' AND ic.table_name = ref.t AND ic.column_name = ref.c)
    THEN (xpath('/row/n/text()', query_to_xml(format(
      'SELECT count(*) AS n FROM public.%I WHERE %I IS NOT NULL AND %I::text !~ ''/storage/v1/object/'' AND %I::text ~ ''^https?://''',
      ref.t, ref.c, ref.c, ref.c), false, true, '')))[1]::text
    END AS other_host
) x
ORDER BY 2, 3;

-- C9. D2 objects must not exist yet (step 70 unapplied); existing delete function shape.
SELECT 'C9 functions' AS check, n.nspname || '.' || p.proname AS fn,
  pg_get_function_identity_arguments(p.oid) AS args, p.prosecdef AS security_definer,
  pg_get_userbyid(p.proowner) AS owner
FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
WHERE (n.nspname = 'public' AND p.proname IN ('delete_my_account', 'media_cleanup_claim', 'media_cleanup_report', 'admin_media_cleanup_status', 'admin_retry_media_cleanup'))
   OR (n.nspname = 'private' AND (p.proname LIKE 'media\_%' OR p.proname IN ('delete_account', 'queue_media_cleanup')))
ORDER BY fn;
SELECT 'C9 tables' AS check, to_regclass('private.media_cleanup_jobs') IS NOT NULL AS jobs_exists,
  to_regclass('private.media_cleanup_items') IS NOT NULL AS items_exists;

-- C10. Storage delete policies (names and commands only).
SELECT 'C10 storage policies' AS check, policyname, cmd, roles
FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects' AND cmd IN ('DELETE', 'ALL')
ORDER BY policyname;

ROLLBACK;
