// Real-Postgres concurrency test for 0116 media cleanup: parallel workers
// never get the same file, only the current lease holder's report counts,
// the final check and the link guard can't miss a link added at the same
// moment, unrelated writes aren't held up, and it stays fast at size.
// Needs a THROWAWAY Postgres you own (never production):
//   PGHOST=/path/to/socket-or-host PGPORT=55432 PGUSER=postgres \
//     node scripts/sql-tests/media_cleanup_concurrency.test.mjs
// Creates and drops its own database. Fake storage rows only.
import postgres from "postgres";
import fs from "node:fs";

if (!process.env.PGHOST) {
  console.log("SKIP: set PGHOST/PGPORT to a throwaway Postgres");
  process.exit(0);
}
const MIG =
  process.env.MIG ??
  new URL("../../drizzle/migrations/0116_media_cleanup.sql", import.meta.url).pathname;
const DB = `revmate_media_${process.pid}`;
const admin = postgres({ database: "postgres", max: 1, onnotice: () => {} });
await admin.unsafe(`CREATE DATABASE ${DB}`);
const sql = postgres({ database: DB, max: 20, onnotice: () => {} });
let failures = 0;
const ok = (name, cond, extra = "") => {
  if (cond) console.log("PASS", name);
  else {
    failures++;
    console.log("FAIL", name, extra);
  }
};
const GONE = "00000000-0000-4000-8000-0000000000aa";
try {
  await sql.unsafe(`
    DO $$ BEGIN
      IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN CREATE ROLE anon NOLOGIN; END IF;
      IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN CREATE ROLE authenticated NOLOGIN; END IF;
      IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'service_role') THEN CREATE ROLE service_role NOLOGIN; END IF;
    END $$;
    CREATE SCHEMA private; CREATE SCHEMA auth; CREATE SCHEMA storage;
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE
      AS $$ SELECT nullif(current_setting('request.uid', true), '')::uuid $$;
    CREATE TABLE auth.users (id uuid PRIMARY KEY);
    CREATE TABLE storage.objects (id serial PRIMARY KEY, bucket_id text, name text, owner uuid, owner_id text,
      UNIQUE (bucket_id, name));
    CREATE TABLE public.profiles (user_id uuid PRIMARY KEY, role text DEFAULT 'user', avatar_url text,
      cover_photo_url text, created_at timestamptz DEFAULT now());
    CREATE FUNCTION public.is_admin(check_user_id uuid) RETURNS boolean LANGUAGE sql STABLE
      AS $$ SELECT EXISTS (SELECT 1 FROM public.profiles WHERE user_id = check_user_id AND role = 'admin') $$;
    CREATE TABLE public.posts (user_id uuid, image_url text, likes int DEFAULT 0);
    CREATE TABLE public.messages (sender_id uuid, image_path text, body text);
    CREATE TABLE public.notifications (action_url text);
    CREATE FUNCTION storage.protect_delete() RETURNS trigger LANGUAGE plpgsql AS $$
    BEGIN
      IF coalesce(current_setting('storage.allow_delete_query', true), '') <> 'true' THEN
        RAISE EXCEPTION 'Direct deletion from storage tables is not allowed. Use the Storage API instead.';
      END IF;
      RETURN OLD;
    END $$;
    CREATE TRIGGER protect_objects_delete BEFORE DELETE ON storage.objects
      FOR EACH ROW EXECUTE FUNCTION storage.protect_delete();
    CREATE TABLE public.community_groups (id serial PRIMARY KEY, owner_id uuid, cover_url text, icon_url text);
  `);
  await sql.unsafe(fs.readFileSync(MIG, "utf8"));
  await sql.unsafe(`INSERT INTO storage.objects (bucket_id, name, owner, owner_id)
    SELECT 'post-images', '${GONE}/' || g || '.jpg', '${GONE}', '${GONE}' FROM generate_series(1, 300) g`);
  await sql.unsafe(`SELECT private.queue_media_cleanup('${GONE}')`);
  const queued = (await sql`SELECT count(*)::int n FROM private.media_cleanup_items`)[0].n;
  ok("300 files queued", queued === 300, `queued=${queued}`);

  // 4 workers claim at once, each holding its transaction open 300 ms.
  const claim = () =>
    sql.begin(async (tx) => {
      const rows =
        await tx`SELECT item_id::int AS id, lease::text AS lease, path FROM public.media_cleanup_claim(100)`;
      await tx`SELECT pg_sleep(0.3)`;
      return rows;
    });
  const batches = await Promise.all([claim(), claim(), claim(), claim()]);
  const ids = batches.flat().map((r) => r.id);
  ok(
    "4 parallel claims: no file handed to two workers",
    new Set(ids).size === ids.length,
    `${ids.length} vs ${new Set(ids).size}`,
  );
  ok(
    "…and together they cover all 300 (each ≤ 100)",
    ids.length === 300 && batches.every((b) => b.length <= 100),
    batches.map((b) => b.length).join(","),
  );

  // Lease runs out; a second worker re-claims batch 0. Old and new holder
  // then report at the same moment.
  const old = batches[0];
  await sql`UPDATE private.media_cleanup_items SET lease_until = now() - interval '1 second' WHERE id = ANY(${old.map((r) => r.id)})`;
  const reclaimed =
    await sql`SELECT item_id::int AS id, lease::text AS lease, path FROM public.media_cleanup_claim(100)`;
  ok(
    "expired lease re-claimed with new tokens",
    reclaimed.length === old.length &&
      reclaimed.every((r) => !old.some((o) => o.lease === r.lease)),
  );
  const apiDelete = (names) =>
    sql.begin(async (tx) => {
      await tx`SELECT set_config('storage.allow_delete_query', 'true', true)`;
      await tx`DELETE FROM storage.objects WHERE name = ANY(${names})`;
    });
  let blocked = false;
  await sql`DELETE FROM storage.objects`.catch(() => (blocked = true));
  ok("plain SQL delete of storage rows is refused (like protect_objects_delete)", blocked);
  await apiDelete(reclaimed.map((r) => r.path));
  const report = (done, failed) =>
    sql
      .begin(
        (tx) => tx`SELECT public.media_cleanup_report(${tx.json(done)}, ${tx.json(failed)}) AS n`,
      )
      .then((r) => r[0].n);
  const [staleN, freshN] = await Promise.all([
    report(
      [],
      old.map((r) => ({ id: r.id, lease: r.lease, code: "storage_error" })),
    ),
    report(
      reclaimed.map((r) => ({ id: r.id, lease: r.lease })),
      [],
    ),
  ]);
  ok(
    "stale holder's report ignored, current holder's counted",
    staleN === 0 && freshN === reclaimed.length,
    `stale=${staleN} fresh=${freshN}`,
  );
  const st =
    await sql`SELECT status, count(*)::int n FROM private.media_cleanup_items WHERE id = ANY(${old.map((r) => r.id)}) GROUP BY status`;
  ok(
    "those files end up done, none reset by the stale report",
    st.length === 1 && st[0].status === "done",
    JSON.stringify(st),
  );
  // ---- Final check vs. writers racing it (separate connections) ----
  const ALICE = "00000000-0000-4000-8000-0000000000a1";
  const B = "00000000-0000-4000-8000-0000000000b2";
  let round = 0;
  const fresh = async (n) => {
    round++;
    await sql`TRUNCATE private.media_cleanup_items, private.media_cleanup_jobs CASCADE`;
    await sql.unsafe(
      `SET session_replication_role = replica; DELETE FROM storage.objects; SET session_replication_role = DEFAULT`,
    );
    await sql.unsafe(`INSERT INTO storage.objects (bucket_id, name, owner, owner_id)
      SELECT 'post-images', '${B}/' || md5(${round * 1000} + g || '')::uuid || '.jpg', '${B}', '${B}' FROM generate_series(1, ${n}) g`);
    await sql.unsafe(`SELECT private.queue_media_cleanup('${B}')`);
    return sql`SELECT item_id::int AS id, lease::text AS lease, path FROM public.media_cleanup_claim(100)`;
  };
  const confirm = (items) =>
    sql`SELECT item_id::int AS id FROM public.media_cleanup_confirm(${sql.json(items.map((i) => ({ id: i.id, lease: i.lease })))})`;

  // 1. A writer adds a link (not yet committed) as the check starts: the
  //    check waits for it, then sees it and keeps the file.
  {
    const [c] = await fresh(1);
    const t0 = Date.now();
    let confirmedAt = 0;
    const writer = sql.begin(async (tx) => {
      await tx`INSERT INTO public.posts (user_id, image_url) VALUES (${ALICE}, ${"https://h/storage/v1/object/public/post-images/" + c.path})`;
      await tx`SELECT pg_sleep(0.4)`;
    });
    await new Promise((r) => setTimeout(r, 100));
    const got = await confirm([c]).then((r) => ((confirmedAt = Date.now()), r));
    await writer;
    const st = (await sql`SELECT status FROM private.media_cleanup_items WHERE id = ${c.id}`)[0]
      .status;
    ok(
      "link being written as the check runs: check waits, then keeps the file",
      got.length === 0 && st === "kept_shared" && confirmedAt - t0 >= 350,
      `got=${got.length} st=${st} waited=${confirmedAt - t0}`,
    );
  }
  // 2. Check passes first (held open, like the worker removing); a writer
  //    trying to add a link waits, then is refused.
  {
    const [c] = await fresh(1);
    const held = sql.begin(async (tx) => {
      const r =
        await tx`SELECT item_id FROM public.media_cleanup_confirm(${tx.json([{ id: c.id, lease: c.lease }])})`;
      await tx`SELECT pg_sleep(0.4)`;
      return r;
    });
    await new Promise((r) => setTimeout(r, 100));
    let err = "";
    await sql`INSERT INTO public.messages (sender_id, image_path) VALUES (${ALICE}, ${c.path})`.catch(
      (e) => (err = e.message),
    );
    const r = await held;
    ok(
      "link written just after the check passed is refused, file not shared",
      r.length === 1 && err.includes("MEDIA_REMOVED"),
      err,
    );
  }
  // 3. Unrelated writes are not held up while a check holds its locks.
  {
    const [c] = await fresh(1);
    const held = sql.begin(async (tx) => {
      await tx`SELECT * FROM public.media_cleanup_confirm(${tx.json([{ id: c.id, lease: c.lease }])})`;
      await tx`SELECT pg_sleep(1)`;
    });
    await new Promise((r) => setTimeout(r, 100));
    const t0 = Date.now();
    await sql`INSERT INTO public.posts (user_id, image_url) VALUES (${ALICE}, ${"https://h/storage/v1/object/public/post-images/" + ALICE + "/a.jpg"})`;
    await sql`INSERT INTO public.posts (user_id, image_url) VALUES (${ALICE}, NULL)`;
    await sql`UPDATE public.posts SET likes = likes + 1`;
    await sql`INSERT INTO public.messages (sender_id, body) VALUES (${ALICE}, 'hi')`;
    const took = Date.now() - t0;
    await held;
    ok(
      "other members' uploads, likes and messages don't wait for a check",
      took < 300,
      `took=${took}ms`,
    );
  }
  // 4. Two workers confirming overlapping files in opposite orders: no deadlock.
  {
    const cs = await fresh(40);
    const a = cs.slice(0, 30),
      b = cs.slice(10).reverse();
    const both = await Promise.allSettled([confirm(a), confirm(b)]);
    ok(
      "overlapping confirms don't deadlock",
      both.every((x) => x.status === "fulfilled"),
      JSON.stringify(both.map((x) => x.reason?.message)),
    );
  }
  // 5. Size: 20,000 posts + 20,000 messages + 5,000 other links.
  {
    await sql.unsafe(`INSERT INTO public.posts (user_id, image_url)
      SELECT '${ALICE}', 'https://h/storage/v1/object/public/post-images/${ALICE}/' || md5(g::text) || '.jpg' FROM generate_series(1, 20000) g;
      INSERT INTO public.messages (sender_id, image_path)
      SELECT '${ALICE}', '${ALICE}/' || md5(g::text) || '.jpg' FROM generate_series(1, 20000) g;
      INSERT INTO public.notifications (action_url) SELECT '/p/' || g FROM generate_series(1, 5000) g;
      ANALYZE;`);
    const cs = await fresh(100);
    let t0 = Date.now();
    const got = await confirm(cs);
    const confirmMs = Date.now() - t0;
    ok(
      "final check of 100 files across 45,000 rows is quick",
      got.length === 100 && confirmMs < 3000,
      `${confirmMs}ms, ${got.length}`,
    );
    const ins = async () => {
      const t = Date.now();
      await sql.unsafe(`INSERT INTO public.posts (user_id, image_url)
        SELECT '${ALICE}', 'https://h/storage/v1/object/public/post-images/${ALICE}/' || gen_random_uuid() || '.jpg' FROM generate_series(1, 2000)`);
      return Date.now() - t;
    };
    const withGuard = await ins();
    await sql`ALTER TABLE public.posts DISABLE TRIGGER media_ref_guard`;
    const without = await ins();
    await sql`ALTER TABLE public.posts ENABLE TRIGGER media_ref_guard`;
    console.log(
      `  info: 2,000 inserts with guard ${withGuard}ms, without ${without}ms; confirm(100) ${confirmMs}ms`,
    );
    ok(
      "link guard adds little to ordinary uploads (< 1ms a row)",
      withGuard - without < 2000,
      `${withGuard} vs ${without}`,
    );
  }
} finally {
  await sql.end();
  await admin.unsafe(`DROP DATABASE IF EXISTS ${DB} WITH (FORCE)`);
  await admin.end();
}
console.log(failures ? `\n${failures} FAILED` : "\nALL PASSED");
process.exit(failures ? 1 : 0);
