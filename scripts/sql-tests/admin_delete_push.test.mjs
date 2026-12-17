// Tests migration 0096 (admin delete + push status) and its rollback on an in-memory Postgres.
// Run with: npm install --no-save @electric-sql/pglite && node scripts/sql-tests/admin_delete_push.test.mjs
// private.delete_account is stubbed (it's the existing, already-live erasure); this checks who may call it.
import { PGlite } from "@electric-sql/pglite";
import fs from "node:fs";

const MIG = new URL("../../drizzle/migrations/", import.meta.url).pathname;
const db = new PGlite();
let failures = 0;
const ok = (name, cond, extra = "") => { if (cond) console.log("PASS", name); else { failures++; console.log("FAIL", name, extra); } };
async function as(uid, fn) {
  await db.exec(`SET ROLE ${uid ? "authenticated" : "anon"}; SELECT set_config('request.jwt.claim.sub', '${uid ?? ""}', false);`);
  try { return await fn(); } finally { await db.exec("RESET ROLE;"); }
}
async function tryQ(sql) { try { const r = await db.query(sql); return { rows: r.rows }; } catch (e) { return { error: e.message }; } }

const ADM = "00000000-0000-0000-0000-0000000000ad";
const ADM2 = "00000000-0000-0000-0000-0000000000ae";
const BANNED = "00000000-0000-0000-0000-0000000000b1";
const ACTIVE = "00000000-0000-0000-0000-0000000000a1";
const REMOVED = "00000000-0000-0000-0000-0000000000c1";

await db.exec(`
  CREATE ROLE anon NOLOGIN; CREATE ROLE authenticated NOLOGIN;
  GRANT USAGE ON SCHEMA public TO anon, authenticated;
  CREATE SCHEMA auth; CREATE SCHEMA private;
  GRANT USAGE ON SCHEMA auth TO anon, authenticated;
  CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  GRANT EXECUTE ON FUNCTION auth.uid() TO anon, authenticated;
  CREATE TABLE auth.users (id uuid PRIMARY KEY);
  CREATE TABLE public.profiles (user_id uuid PRIMARY KEY, role text NOT NULL DEFAULT 'user', account_status text NOT NULL DEFAULT 'active');
  CREATE TABLE public.push_subscriptions (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL, endpoint text, created_at timestamptz NOT NULL DEFAULT now());
  CREATE FUNCTION private.delete_account(uid uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER AS $$
  BEGIN DELETE FROM public.profiles WHERE user_id = uid; DELETE FROM auth.users WHERE id = uid; END $$;
  REVOKE ALL ON FUNCTION private.delete_account(uuid) FROM PUBLIC;
`);
for (const [id, role, status] of [[ADM, "admin", "active"], [ADM2, "admin", "banned"], [BANNED, "user", "banned"], [ACTIVE, "user", "active"], [REMOVED, "user", "removed"]]) {
  await db.exec(`INSERT INTO auth.users VALUES ('${id}'); INSERT INTO public.profiles VALUES ('${id}', '${role}', '${status}');`);
}
await db.exec(`INSERT INTO public.push_subscriptions (user_id, endpoint) VALUES ('${ACTIVE}', 'a'), ('${ACTIVE}', 'b'), ('${BANNED}', 'c');`);

await db.exec(fs.readFileSync(MIG + "0096_admin_delete_and_push_status.sql", "utf8"));

const del = (uid, who) => as(uid, () => tryQ(`SELECT public.admin_delete_account('${who}')`));
const exists = async (id) => (await db.query(`SELECT 1 FROM auth.users WHERE id = '${id}'`)).rows.length === 1;

ok("anon can't delete", (await del(null, BANNED)).error);
ok("member can't delete", /Only admins/.test((await del(ACTIVE, BANNED)).error ?? ""));
ok("banned admin can't delete", /Only admins/.test((await del(ADM2, BANNED)).error ?? ""));
ok("admin can't delete self", /own account/.test((await del(ADM, ADM)).error ?? ""));
ok("admin can't delete another admin", /admin access/.test((await del(ADM, ADM2)).error ?? ""));
ok("admin can't delete an active account", /Remove or ban/.test((await del(ADM, ACTIVE)).error ?? ""));
ok("active account still there", await exists(ACTIVE));
ok("unknown account", /not found/.test((await del(ADM, "00000000-0000-0000-0000-000000000999")).error ?? ""));
ok("admin deletes a banned account", !(await del(ADM, BANNED)).error && !(await exists(BANNED)));
ok("admin deletes a removed account", !(await del(ADM, REMOVED)).error && !(await exists(REMOVED)));

const push = (uid) => as(uid, () => tryQ(`SELECT * FROM public.admin_push_status()`));
ok("member can't see push status", /Only admins/.test((await push(ACTIVE)).error ?? ""));
ok("anon can't see push status", (await push(null)).error);
const rows = (await push(ADM)).rows ?? [];
const mine = rows.find((r) => r.member_id === ACTIVE);
ok("admin sees device counts", mine?.devices === 2 && rows.every((r) => !("endpoint" in r)), JSON.stringify(rows));

await db.exec(fs.readFileSync(MIG + "0096_admin_delete_and_push_status_down.sql", "utf8"));
ok("rollback removes functions", (await tryQ(`SELECT public.admin_push_status()`)).error);
ok("rollback keeps data", (await db.query(`SELECT count(*)::int n FROM public.push_subscriptions`)).rows[0].n === 3);

console.log(failures ? `${failures} FAILED` : "ALL PASSED");
process.exit(failures ? 1 : 0);
