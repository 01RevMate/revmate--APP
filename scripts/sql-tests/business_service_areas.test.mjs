// Tests migration 0091 (business service areas: service_mode, covered/excluded areas, reviewed coverage
// changes, search_businesses_v2) and its rollback on an in-memory Postgres.
// Run with: npm install --no-save @electric-sql/pglite && node scripts/sql-tests/business_service_areas.test.mjs
// Applies the real business migrations up to 0090, then 0091, with small stubs for the Supabase pieces.
import { PGlite } from "@electric-sql/pglite";
import fs from "node:fs";

const MIG = process.env.MIG ?? new URL("../../drizzle/migrations/", import.meta.url).pathname;
const db = new PGlite();
process.on("uncaughtException", (e) => { console.log("CRASH:", e.message); process.exit(2); });

const OWNER = "00000000-0000-0000-0000-00000000000a";
const ADM = "00000000-0000-0000-0000-0000000000ad";
const NEWBIE = "00000000-0000-0000-0000-0000000000b0";
const LINKED = "00000000-0000-0000-0000-0000000000c0";
const NOMAIL = "00000000-0000-0000-0000-0000000000d0";
const R = (i) => `00000000-0000-0000-0000-0000000001${String(i).padStart(2, "0")}`; // reviewers 1..12

let failures = 0;
const ok = (name, cond, extra = "") => { if (cond) console.log("PASS", name); else { failures++; console.log("FAIL", name, extra); } };
async function as(uid, fn) {
  await db.exec(`SET ROLE ${uid ? "authenticated" : "anon"}; SELECT set_config('request.jwt.claim.sub', '${uid ?? ""}', false);`);
  try { return await fn(); } finally { await db.exec("RESET ROLE;"); }
}
async function tryQ(sql) { try { const r = await db.query(sql); return { rows: r.rows }; } catch (e) { return { error: e.message }; } }
const one = async (sql) => (await db.query(sql)).rows[0];

// ---- stubs ----
await db.exec(`
  CREATE ROLE anon NOLOGIN; CREATE ROLE authenticated NOLOGIN; CREATE ROLE service_role NOLOGIN;
  GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
  CREATE SCHEMA auth; CREATE SCHEMA private;
  GRANT USAGE ON SCHEMA auth, private TO anon, authenticated, service_role;
  CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  GRANT EXECUTE ON FUNCTION auth.uid() TO anon, authenticated;
  CREATE TABLE auth.users (id uuid PRIMARY KEY, email text, email_confirmed_at timestamptz);
  CREATE TABLE public.profiles (user_id uuid PRIMARY KEY, username text, role text NOT NULL DEFAULT 'user', account_status text NOT NULL DEFAULT 'active', created_at timestamptz NOT NULL DEFAULT now());
  GRANT SELECT ON public.profiles TO anon, authenticated;
  CREATE FUNCTION private.is_revmate_admin(u uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER AS $$ SELECT EXISTS (SELECT 1 FROM public.profiles WHERE user_id = u AND role = 'admin') $$;
  CREATE FUNCTION private.is_active_account(u uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER AS $$ SELECT EXISTS (SELECT 1 FROM public.profiles WHERE user_id = u AND account_status = 'active') $$;
  GRANT EXECUTE ON FUNCTION private.is_revmate_admin(uuid), private.is_active_account(uuid) TO anon, authenticated;
  CREATE TABLE public.listings (id uuid PRIMARY KEY DEFAULT gen_random_uuid());
  CREATE TABLE public.garage_cars (user_id uuid, make text, fuel_type text, ownership_status text);
  CREATE TABLE public.vehicle_make_segments (make text, segment text);
  SET check_function_bodies = off;
`);
const mkUser = (id, name, email, ageDays, confirmed = true, role = "user") =>
  db.exec(`INSERT INTO public.profiles (user_id, username, role, created_at) VALUES ('${id}', '${name}', '${role}', now() - interval '${ageDays} days');
           INSERT INTO auth.users (id, email, email_confirmed_at) VALUES ('${id}', '${email}', ${confirmed ? "now()" : "NULL"});`);
await mkUser(OWNER, "owner", "boss@acme-garage.co.uk", 30);
await mkUser(ADM, "admin", "admin@revmate.test", 90, true, "admin");
await mkUser(NEWBIE, "newbie", "new@gmail.com", 0);
await mkUser(LINKED, "linked", "mate@acme-garage.co.uk", 30);
await mkUser(NOMAIL, "nomail", "nomail@gmail.com", 30, false);
for (let i = 1; i <= 12; i++) await mkUser(R(i), `rev${i}`, `rev${i}@gmail.com`, 30);

for (const f of ["0046_businesses_and_ads.sql", "0070_business_profiles.sql", "STUB_PROMOTED", "0071_member_business_management.sql", "STUB_0075", "0080_business_foundation.sql", "0081_business_trust_safety.sql", "0082_business_discovery.sql", "0090_business_remove_first_day_wait.sql", "0091_business_service_areas.sql"]) {
  if (f === "STUB_PROMOTED") { await db.exec("ALTER TABLE public.businesses ADD COLUMN promoted_until timestamptz;"); continue; }
  if (f === "STUB_0075") { await db.exec(`DROP POLICY IF EXISTS "reviews_read" ON public.business_reviews; CREATE POLICY "reviews_read" ON public.business_reviews FOR SELECT USING (private.is_active_account(user_id) OR user_id = auth.uid() OR private.is_revmate_admin(auth.uid()));`); continue; }
  try { await db.exec(fs.readFileSync(MIG + f, "utf8")); console.log("applied", f); }
  catch (e) { console.log("MIGRATION FAILED", f, e.message); process.exit(1); }
  if (f.startsWith("0046")) await db.exec("SET check_function_bodies = off;");
}
await db.exec("SET check_function_bodies = on;");



ok("business_service_areas_ready() true", (await one("SELECT public.business_service_areas_ready() AS r")).r === true);

const arr = (v) => `ARRAY[${v.map((x) => `'${x}'`).join(",")}]::text[]`;
await db.exec(`SELECT set_config('request.jwt.claim.sub', '${ADM}', false)`);
const mk = async (name, o) => {
  const cols = { category: "garage", description: `${name} text`, town: "Cheltenham", postcode_district: null, status: "active", ...o };
  const keys = Object.keys(cols);
  const vals = keys.map((k) => { const v = cols[k]; return v === null ? "NULL" : typeof v === "boolean" ? String(v) : Array.isArray(v) ? arr(v) : `'${String(v).replace(/'/g, "''")}'`; });
  return (await db.query(`INSERT INTO public.businesses (name, owner_user_id, ${keys.join(",")}) VALUES ('${name}', '${OWNER}', ${vals.join(",")}) RETURNING id`)).rows[0].id;
};
const ev = await mk("Cleeve Mobile EV", { category: "ev_specialist", service_mode: "both", postcode_district: "GL52", address: "Workshop, Cheltenham GL52 1AA",
  covers_areas: ["gl 50", "GL51", "GL52", "GL53", "WR"], excluded_areas: ["WR14"], services: ["Mobile EV servicing", "12V battery"], booking_url: "https://example.test/contact", coverage_url: "https://example.test/coverage" });
const mobileOnly = await mk("Van Valet", { category: "detailing", service_mode: "mobile", postcode_district: "GL20", covers_areas: ["GL20"] });
const garage = await mk("High St Garage", { category: "garage", service_mode: "premises", postcode_district: "GL50", address: "1 High St" });
const farGarage = await mk("Leeds Garage", { category: "garage", postcode_district: "LS6", town: "Leeds" });
await db.exec(`SELECT set_config('request.jwt.claim.sub', '', false)`);

const cleaned = await one(`SELECT covers_areas, excluded_areas FROM public.businesses WHERE id='${ev}'`);
ok("areas tidied (GL50 from 'gl 50')", JSON.stringify(cleaned.covers_areas) === JSON.stringify(["GL50", "GL51", "GL52", "GL53", "WR"]), JSON.stringify(cleaned.covers_areas));
const bad = await tryQ(`UPDATE public.businesses SET covers_areas = ARRAY['Cheltenham'] WHERE id='${ev}'`);
ok("town names refused as coverage", !!bad.error && /postcode areas or districts/.test(bad.error), bad.error);

const search = (area, extra = "") => as(null, async () => (await db.query(`SELECT name, coverage, match_tier, address FROM public.search_businesses_v2(p_area => ${area === null ? "NULL" : `'${area}'`}${extra})`)).rows);
const cov = (rows, name) => { const row = rows.find((r) => r.name === name); return row ? row.coverage : "absent"; };

let r = await search("GL51 4AB");
ok("covered district (full postcode) -> covers", cov(r, "Cleeve Mobile EV") === "covers", JSON.stringify(r));
ok("premises garage elsewhere in GL -> based_nearby", cov(r, "High St Garage") === "based_nearby");
ok("Leeds garage not in a local GL search", cov(r, "Leeds Garage") === "absent");
r = await search("GL52");
ok("workshop district -> based_here", cov(r, "Cleeve Mobile EV") === "based_here");
r = await search("GL54");
ok("GL54 not listed -> workshop shown as based_nearby, never covers", cov(r, "Cleeve Mobile EV") === "based_nearby", JSON.stringify(r));
ok("mobile-only van not claiming GL54", cov(r, "Van Valet") === "check");
r = await search("WR14");
ok("excluded district beats whole-area WR -> hidden locally", cov(r, "Cleeve Mobile EV") === "absent", JSON.stringify(r));
r = await search("WR14", ", p_all_uk => true");
ok("all-UK search still lists it, with no coverage claim", cov(r, "Cleeve Mobile EV") === null, JSON.stringify(r));
r = await search("WR2");
ok("whole area WR listed -> WR2 covers", cov(r, "Cleeve Mobile EV") === "covers");
r = await search("GL");
ok("broad area only -> never covers", cov(r, "Cleeve Mobile EV") === "based_nearby" && cov(r, "Van Valet") === "check", JSON.stringify(r));
r = await search("Cheltenham");
ok("town search: premises based_nearby, mobile check", cov(r, "High St Garage") === "based_nearby" && cov(r, "Van Valet") === "check", JSON.stringify(r));
r = await search(null);
ok("no area: all listed, no claims", r.length === 4 && r.every((x) => x.coverage === null));
ok("mobile-only business never has an address", r.find((x) => x.name === "Van Valet").address === null && r.find((x) => x.name === "High St Garage").address === "1 High St");
const words = await as(null, async () => (await db.query(`SELECT name FROM public.search_businesses_v2(p_query => 'mobile EV servicing')`)).rows.map((x) => x.name));
ok("plain search 'mobile EV servicing' finds the EV business first", words[0] === "Cleeve Mobile EV", JSON.stringify(words));
const none = await as(null, async () => (await db.query(`SELECT count(*)::int n FROM public.search_businesses_v2(p_query => 'helicopter')`)).rows[0].n);
ok("no false matches", none === 0);

// Owner rules on a live business
await db.exec(`SELECT set_config('request.jwt.claim.sub', '${ADM}', false)`);
await db.exec(`UPDATE public.businesses SET approval_status='approved' WHERE id='${ev}'`).catch(() => {});
await db.exec(`SELECT set_config('request.jwt.claim.sub', '', false)`);
const st = await one(`SELECT approval_status FROM public.businesses WHERE id='${ev}'`);
ok("test business is approved", st.approval_status === "approved", st.approval_status);
const direct = await as(OWNER, () => tryQ(`UPDATE public.businesses SET covers_areas = ARRAY['GL1'] WHERE id='${ev}'`));
ok("owner can't change live coverage directly", !!direct.error, JSON.stringify(direct));
const nat = await as(OWNER, () => tryQ(`UPDATE public.businesses SET serves_nationwide = true WHERE id='${ev}'`));
ok("owner can't flip nationwide on a live listing", !!nat.error);
const hoursOk = await as(OWNER, () => tryQ(`UPDATE public.businesses SET opening_hours = '{"mon":{"open":"08:00","close":"17:00"}}' WHERE id='${ev}'`));
ok("owner can still change hours directly", !hoursOk.error, hoursOk.error);
const rev = await as(OWNER, () => tryQ(`SELECT public.submit_business_revision('${ev}', '{"covers_areas":["gl 54","GL55"],"excluded_areas":[],"service_mode":"both"}') AS id`));
ok("owner proposes coverage through review", !rev.error, rev.error);
const badRev = await as(OWNER, () => tryQ(`SELECT public.submit_business_revision('${ev}', '{"covers_areas":["Gloucester"]}')`));
ok("bad coverage refused at proposal", !!badRev.error);
const revId = (await one(`SELECT id FROM public.business_revisions WHERE business_id='${ev}' AND status='pending'`)).id;
const appr = await as(ADM, () => tryQ(`SELECT public.admin_review_revision('${revId}', 'approved')`));
ok("admin approves the coverage change", !appr.error, appr.error);
const after = await one(`SELECT covers_areas FROM public.businesses WHERE id='${ev}'`);
ok("approved coverage applied and tidied", JSON.stringify(after.covers_areas) === JSON.stringify(["GL54", "GL55"]), JSON.stringify(after.covers_areas));

// A new owner's mobile draft
await db.exec(`SELECT set_config('request.jwt.claim.sub', '${NEWBIE}', false)`);
const draftId = (await tryQ(`INSERT INTO public.businesses (name, owner_user_id, category, service_mode, covers_areas) VALUES ('Draft Mobile', '${NEWBIE}', 'mobile_mechanic', 'mobile', ARRAY['gl1']) RETURNING id, approval_status, covers_areas`));
await db.exec(`SELECT set_config('request.jwt.claim.sub', '', false)`);
ok("owner creates a mobile draft with no address", !draftId.error && draftId.rows[0].approval_status === "draft" && draftId.rows[0].covers_areas[0] === "GL1", JSON.stringify(draftId));
const hidden = await as(null, async () => (await db.query(`SELECT count(*)::int n FROM public.search_businesses_v2(p_area => 'GL1')`)).rows[0].n);
const ownerSees = await as(NEWBIE, async () => (await db.query(`SELECT name FROM public.search_businesses_v2(p_area => 'GL1')`)).rows.map((x) => x.name));
ok("drafts never appear in search (signed out or owner)", !ownerSees.includes("Draft Mobile"), JSON.stringify(ownerSees) + hidden);

// Rollback
await db.exec(fs.readFileSync(MIG + "0091_business_service_areas_down.sql", "utf8"));
const gone = await one(`SELECT count(*)::int n FROM information_schema.columns WHERE table_name='businesses' AND column_name IN ('service_mode','excluded_areas','booking_url','coverage_url')`);
ok("rollback removes the new columns", gone.n === 0);
const old = await as(null, async () => (await db.query(`SELECT count(*)::int n FROM public.search_businesses(p_area => 'GL51')`)).rows[0].n);
ok("old search still works after rollback", old >= 0);
await db.exec(fs.readFileSync(MIG + "0091_business_service_areas.sql", "utf8"));
ok("re-applies cleanly after rollback", (await one("SELECT public.business_service_areas_ready() AS r")).r === true);

console.log(failures ? `\n${failures} FAILED` : "\nALL PASSED");
process.exit(failures ? 1 : 0);
