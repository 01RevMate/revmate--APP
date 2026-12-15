// Tests migration 0092 (charger check-ins) and its rollback on an in-memory Postgres.
// Run with: npm install --no-save @electric-sql/pglite && node scripts/sql-tests/charger_reports.test.mjs
import { PGlite } from "@electric-sql/pglite";
import fs from "node:fs";

const MIG = process.env.MIG ?? new URL("../../drizzle/migrations/", import.meta.url).pathname;
const db = new PGlite();
let failures = 0;
const ok = (name, cond, extra = "") => { if (cond) console.log("PASS", name); else { failures++; console.log("FAIL", name, extra); } };
async function as(uid, fn) {
  await db.exec(`SET ROLE ${uid ? "authenticated" : "anon"}; SELECT set_config('request.jwt.claim.sub', '${uid ?? ""}', false);`);
  try { return await fn(); } finally { await db.exec("RESET ROLE;"); }
}
const tryQ = async (sql) => { try { return { rows: (await db.query(sql)).rows }; } catch (e) { return { error: e.message }; } };
const A = "00000000-0000-0000-0000-00000000000a", B = "00000000-0000-0000-0000-00000000000b", ADM = "00000000-0000-0000-0000-0000000000ad";

await db.exec(`
  CREATE ROLE anon NOLOGIN; CREATE ROLE authenticated NOLOGIN; CREATE ROLE service_role NOLOGIN;
  GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
  CREATE SCHEMA auth; CREATE SCHEMA private;
  GRANT USAGE ON SCHEMA auth, private TO anon, authenticated, service_role;
  CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  GRANT EXECUTE ON FUNCTION auth.uid() TO anon, authenticated;
  CREATE TABLE public.profiles (user_id uuid PRIMARY KEY, role text NOT NULL DEFAULT 'user', account_status text NOT NULL DEFAULT 'active');
  CREATE FUNCTION private.is_revmate_admin(u uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER AS $$ SELECT EXISTS (SELECT 1 FROM public.profiles WHERE user_id = u AND role = 'admin') $$;
  CREATE FUNCTION private.is_active_account(u uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER AS $$ SELECT EXISTS (SELECT 1 FROM public.profiles WHERE user_id = u AND account_status = 'active') $$;
  GRANT EXECUTE ON FUNCTION private.is_revmate_admin(uuid), private.is_active_account(uuid) TO anon, authenticated;
  INSERT INTO public.profiles (user_id) VALUES ('${A}'), ('${B}');
  INSERT INTO public.profiles (user_id, role) VALUES ('${ADM}', 'admin');
`);
await db.exec(fs.readFileSync(MIG + "0092_charger_reports.sql", "utf8"));
ok("ready()", (await db.query("SELECT public.charger_reports_ready() r")).rows[0].r === true);

const rep = (uid, id, outcome, extra = "") => as(uid, () => tryQ(`INSERT INTO public.charger_reports (charger_id, outcome${extra ? ", connector" : ""}, user_id) VALUES ('${id}', '${outcome}'${extra ? `, '${extra}'` : ""}, '${B}') RETURNING user_id`));
let r = await rep(A, "node/123", "payment", "ccs");
ok("member reports a card reader problem; user_id forced to themselves", !r.error && r.rows[0].user_id === A, JSON.stringify(r));
r = await rep(A, "node/123", "worked");
ok("same charger again within 10 minutes is refused", !!r.error && /a moment ago/.test(r.error));
ok("bad charger id refused", !!(await rep(A, "https://evil", "worked")).error);
ok("bad outcome refused", !!(await rep(A, "node/1", "exploded")).error);
ok("signed-out can't report", !!(await rep(null, "node/9", "worked")).error);
await rep(B, "node/123", "wont_start");
await rep(B, "ocm/55", "worked");

const status = await as(null, async () => (await db.query(`SELECT * FROM public.charger_status(ARRAY['node/123','ocm/55','node/999'])`)).rows);
const s123 = status.find((s) => s.charger_id === "node/123");
ok("signed-out sees status for reported chargers only", status.length === 2, JSON.stringify(status));
ok("latest outcome and problem count", s123.latest_outcome === "wont_start" && s123.problems_24h === 2 && s123.worked_24h === 0, JSON.stringify(s123));
ok("status never names who reported", !Object.keys(s123).some((k) => /user/.test(k)));
ok("times rounded to 5 minutes", new Date(s123.latest_at).getUTCMinutes() % 5 === 0 && new Date(s123.latest_at).getUTCSeconds() === 0);
const anonRead = await as(null, () => tryQ(`SELECT * FROM public.charger_reports`));
ok("signed-out can't read raw reports", !!anonRead.error || anonRead.rows.length === 0);
const bRead = await as(B, () => tryQ(`SELECT charger_id FROM public.charger_reports`));
ok("a member only sees their own reports", !bRead.error && bRead.rows.length === 2, JSON.stringify(bRead));
const aDelB = await as(A, () => tryQ(`DELETE FROM public.charger_reports WHERE charger_id = 'ocm/55' RETURNING id`));
ok("can't delete someone else's report", !aDelB.error && aDelB.rows.length === 0);
const aDel = await as(A, () => tryQ(`DELETE FROM public.charger_reports WHERE user_id = '${A}' RETURNING id`));
ok("can delete own report", !aDel.error && aDel.rows.length === 1);
await db.exec(`SELECT set_config('request.jwt.claim.sub', '', false); INSERT INTO public.charger_reports (charger_id, user_id, outcome, created_at) VALUES ('node/777', '${B}', 'broken', now() - interval '8 days')`);
const old = await as(null, async () => (await db.query(`SELECT count(*)::int n FROM public.charger_status(ARRAY['node/777'])`)).rows[0].n);
ok("reports older than 7 days are ignored", old === 0);

await db.exec(fs.readFileSync(MIG + "0092_charger_reports_down.sql", "utf8"));
ok("rollback removes the table", (await db.query(`SELECT to_regclass('public.charger_reports') t`)).rows[0].t === null);
await db.exec(fs.readFileSync(MIG + "0092_charger_reports.sql", "utf8"));
ok("re-applies after rollback", (await db.query("SELECT public.charger_reports_ready() r")).rows[0].r === true);

console.log(failures ? `\n${failures} FAILED` : "\nALL PASSED");
process.exit(failures ? 1 : 0);
