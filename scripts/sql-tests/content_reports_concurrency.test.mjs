// Real-Postgres concurrency test for 0117 report_content (parallel requests
// from one reporter must never pass the 10/day limit or double-insert).
// Needs a THROWAWAY Postgres you own (never production):
//   PGHOST=/path/to/socket-or-host PGPORT=55432 PGUSER=postgres \
//     node scripts/sql-tests/content_reports_concurrency.test.mjs
// Creates and drops its own database. MIG=<file> tests another version.
import postgres from "postgres";
import fs from "node:fs";

if (!process.env.PGHOST) {
  console.log("SKIP: set PGHOST/PGPORT to a throwaway Postgres");
  process.exit(0);
}
const MIG =
  process.env.MIG ??
  new URL("../../drizzle/migrations/0117_content_reports.sql", import.meta.url).pathname;
const DB = `revmate_reports_${process.pid}`;
const admin = postgres({ database: "postgres", max: 1, onnotice: () => {} });
await admin.unsafe(`CREATE DATABASE ${DB}`);
const sql = postgres({ database: DB, max: 40, onnotice: () => {} });
let failures = 0;
const ok = (name, cond, extra = "") => {
  if (cond) console.log("PASS", name);
  else {
    failures++;
    console.log("FAIL", name, extra);
  }
};
const U = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const ME = U(1);
try {
  await sql.unsafe(`
    CREATE SCHEMA private; CREATE SCHEMA auth;
    DO $$ BEGIN
      IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN CREATE ROLE anon NOLOGIN; END IF;
      IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN CREATE ROLE authenticated NOLOGIN; END IF;
      IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'service_role') THEN CREATE ROLE service_role NOLOGIN; END IF;
    END $$;
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE
      AS $$ SELECT nullif(current_setting('request.uid', true), '')::uuid $$;
    CREATE TYPE public.post_report_reason AS ENUM ('spam','scam','sexual_spam','harassment','hate','dangerous','off_topic','other');
    CREATE TYPE public.post_report_status AS ENUM ('open','dismissed','actioned');
    -- Matches the live columns 0117 touches (checked read-only 2026-12-24):
    -- no display_name and no role column; account_status is an enum.
    CREATE TYPE public.account_status AS ENUM ('active','suspended','banned');
    CREATE TABLE public.profiles (user_id uuid NOT NULL UNIQUE, username text NOT NULL,
      account_status public.account_status NOT NULL DEFAULT 'active');
    -- Admins come from the live private.is_revmate_admin helper; stubbed with its own list.
    CREATE TABLE private.test_admins (user_id uuid PRIMARY KEY);
    CREATE TABLE public.user_blocks (blocker_id uuid, blocked_id uuid);
    CREATE TABLE public.posts (id uuid PRIMARY KEY, user_id uuid NOT NULL, group_id uuid,
      audience text NOT NULL DEFAULT 'public', moderation_status text NOT NULL DEFAULT 'published');
    CREATE TABLE public.post_comments (id uuid PRIMARY KEY, post_id uuid, user_id uuid, body text);
    CREATE TABLE public.stories (id uuid PRIMARY KEY, user_id uuid, caption text, media_url text,
      media_type text DEFAULT 'image', expires_at timestamptz NOT NULL);
    CREATE FUNCTION private.is_revmate_admin(u uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER AS
      $$ SELECT EXISTS (SELECT 1 FROM private.test_admins WHERE user_id = u) $$;
    CREATE FUNCTION private.is_active_account(u uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER AS
      $$ SELECT EXISTS (SELECT 1 FROM public.profiles WHERE user_id = u AND account_status = 'active') $$;
    CREATE FUNCTION private.users_are_blocked(a uuid, b uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER AS
      $$ SELECT EXISTS (SELECT 1 FROM public.user_blocks WHERE (blocker_id = a AND blocked_id = b) OR (blocker_id = b AND blocked_id = a)) $$;
    CREATE FUNCTION private.viewer_blocked_profile(v uuid, p uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER AS
      $$ SELECT EXISTS (SELECT 1 FROM public.user_blocks WHERE blocker_id = v AND blocked_id = p) $$;
    CREATE FUNCTION private.can_view_post(pid uuid, viewer uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER AS
      $$ SELECT EXISTS (SELECT 1 FROM public.posts p WHERE p.id = pid AND private.is_active_account(p.user_id)) $$;
  `);
  await sql.unsafe(
    `INSERT INTO public.profiles (user_id, username) SELECT ('00000000-0000-4000-8000-' || lpad(n::text, 12, '0'))::uuid, 'u' || n FROM generate_series(1, 40) n`,
  );
  await sql.unsafe(fs.readFileSync(MIG, "utf8"));

  // Each call: its own connection and transaction, held open 300 ms after the
  // insert so any unserialised count would see the others as not yet there.
  const call = (target) =>
    sql
      .begin(async (tx) => {
        await tx`SELECT set_config('request.uid', ${ME}, true)`;
        const [{ r }] =
          await tx`SELECT public.report_content('profile', ${target}::uuid, 'spam', '') AS r`;
        await tx`SELECT pg_sleep(0.3)`;
        return r;
      })
      .catch((e) => `error: ${e.message}`);

  // 1) 20 different people reported in parallel by one reporter.
  const t0 = Date.now();
  const res = await Promise.all(Array.from({ length: 20 }, (_, i) => call(U(10 + i))));
  const n = (
    await sql`SELECT count(*)::int AS n FROM public.content_reports WHERE reporter_id = ${ME}`
  )[0].n;
  ok("20 parallel reports by one person: exactly 10 stored", n === 10, `stored=${n}`);
  ok(
    "the other 10 get the daily-limit message",
    res.filter((r) => /a lot of reports today/.test(r)).length === 10,
    JSON.stringify(res),
  );
  console.log(`   (${Date.now() - t0} ms; requests queued per reporter)`);

  // 2) Same item reported 8 times in parallel by someone with room left.
  await sql`DELETE FROM public.content_reports`;
  const res2 = await Promise.all(Array.from({ length: 8 }, () => call(U(35))));
  const n2 = (await sql`SELECT count(*)::int AS n FROM public.content_reports`)[0].n;
  ok("same item 8× in parallel: one row", n2 === 1, `rows=${n2}`);
  ok(
    "one 'reported', seven 'already', no errors",
    res2.filter((r) => r === "reported").length === 1 &&
      res2.filter((r) => r === "already").length === 7,
    JSON.stringify(res2),
  );

  // 3) Different reporters are not slowed by each other's lock.
  await sql`DELETE FROM public.content_reports`;
  const t1 = Date.now();
  const res3 = await Promise.all(
    Array.from({ length: 10 }, (_, i) =>
      sql.begin(async (tx) => {
        await tx`SELECT set_config('request.uid', ${U(2 + i)}, true)`;
        const [{ r }] =
          await tx`SELECT public.report_content('profile', ${U(39)}::uuid, 'spam', '') AS r`;
        await tx`SELECT pg_sleep(0.3)`;
        return r;
      }),
    ),
  );
  const took = Date.now() - t1;
  ok(
    "10 different reporters in parallel all succeed",
    res3.every((r) => r === "reported"),
    JSON.stringify(res3),
  );
  ok("…without queueing behind each other (< 2 s)", took < 2000, `${took} ms`);
} finally {
  await sql.end();
  await admin.unsafe(`DROP DATABASE IF EXISTS ${DB} WITH (FORCE)`);
  await admin.end();
}
console.log(failures ? `\n${failures} FAILED` : "\nALL PASSED");
process.exit(failures ? 1 : 0);
