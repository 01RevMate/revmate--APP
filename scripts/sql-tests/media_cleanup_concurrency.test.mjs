// Real-Postgres concurrency test for 0116 media cleanup: parallel workers
// never get the same file, and only the current lease holder's report counts.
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
    CREATE TABLE public.posts (user_id uuid, image_url text);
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
  await sql`DELETE FROM storage.objects WHERE name = ANY(${reclaimed.map((r) => r.path)})`;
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
} finally {
  await sql.end();
  await admin.unsafe(`DROP DATABASE IF EXISTS ${DB} WITH (FORCE)`);
  await admin.end();
}
console.log(failures ? `\n${failures} FAILED` : "\nALL PASSED");
process.exit(failures ? 1 : 0);
