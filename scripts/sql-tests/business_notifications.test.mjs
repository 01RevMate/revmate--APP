// Tests migration 0093 (business notifications) and its rollback on an in-memory Postgres.
// Run with: npm install --no-save @electric-sql/pglite && node scripts/sql-tests/business_notifications.test.mjs
// Applies the real business migrations up to 0091, then 0093, with small stubs for the Supabase pieces.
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
  CREATE TABLE public.notifications (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL, actor_id uuid NOT NULL,
    kind text NOT NULL, message text, action_url text, post_id uuid, group_id uuid, garage_car_id uuid, question_id uuid,
    read_at timestamptz, created_at timestamptz NOT NULL DEFAULT now(), CONSTRAINT notifications_kind_check CHECK (kind <> ''));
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

for (const f of ["0046_businesses_and_ads.sql", "0070_business_profiles.sql", "STUB_PROMOTED", "0071_member_business_management.sql", "STUB_0075", "0080_business_foundation.sql", "0081_business_trust_safety.sql", "0082_business_discovery.sql", "0090_business_remove_first_day_wait.sql", "0091_business_service_areas.sql", "0093_business_notifications.sql"]) {
  if (f === "STUB_PROMOTED") { await db.exec("ALTER TABLE public.businesses ADD COLUMN promoted_until timestamptz;"); continue; }
  if (f === "STUB_0075") { await db.exec(`DROP POLICY IF EXISTS "reviews_read" ON public.business_reviews; CREATE POLICY "reviews_read" ON public.business_reviews FOR SELECT USING (private.is_active_account(user_id) OR user_id = auth.uid() OR private.is_revmate_admin(auth.uid()));`); continue; }
  try { await db.exec(fs.readFileSync(MIG + f, "utf8")); console.log("applied", f); }
  catch (e) { console.log("MIGRATION FAILED", f, e.message); process.exit(1); }
  if (f.startsWith("0046")) await db.exec("SET check_function_bodies = off;");
}
await db.exec("SET check_function_bodies = on;");




const ADM2 = "00000000-0000-0000-0000-0000000000ae";
await mkUser(ADM2, "admin2", "admin2@revmate.test", 90, true, "admin");
ok("business_notifications_ready() true", (await one("SELECT public.business_notifications_ready() AS r")).r === true);
const notes = async (uid, kind) => (await db.query(`SELECT kind, message, action_url, actor_id FROM public.notifications WHERE user_id = '${uid}'${kind ? ` AND kind = '${kind}'` : ""} ORDER BY created_at, message`)).rows;
const clear = () => db.exec("DELETE FROM public.notifications");

// Owner creates and submits a draft -> admins alerted, owner not.
let id;
await as(OWNER, async () => {
  const r = await tryQ(`INSERT INTO public.businesses (name, category, description, town, owner_user_id, status, approval_status, tier)
    VALUES ('Acme Motors', 'garage', 'Servicing and MOT prep in Cheltenham for all makes.', 'Cheltenham', '${OWNER}', 'draft', 'draft', 'listing') RETURNING id`);
  id = r.rows?.[0]?.id;
  ok("owner inserts draft", !!id, r.error);
  const s = await tryQ(`SELECT public.submit_business('${id}')`);
  ok("owner submits", !s.error, s.error);
});
let a1 = await notes(ADM, "business_admin");
ok("both admins alerted about the new business", a1.length === 1 && (await notes(ADM2, "business_admin")).length === 1 && /waiting to be checked: Acme Motors/.test(a1[0].message), JSON.stringify(a1));
ok("admin alert links to admin businesses", a1[0]?.action_url === "/admin?section=businesses");
ok("owner gets nothing for their own submission", (await notes(OWNER)).length === 0);

// Needs changes -> owner told with the reason; admin who decided isn't alerted.
await clear();
await as(ADM, async () => { const r = await tryQ(`SELECT public.admin_review_business('${id}', 'needs_changes', 'Add your trading address')`); ok("admin asks for changes", !r.error, r.error); });
let o = await notes(OWNER, "business_update");
ok("owner told changes are needed, with the reason", o.length === 1 && /needs a few changes.*Add your trading address/.test(o[0].message), JSON.stringify(o));
ok("owner link goes to Manage business", o[0]?.action_url === "/businesses/manage");
ok("message doesn't name the admin", !/admin/i.test(o[0]?.message ?? ""));

// Resubmit -> admin alert; deciding admin (ADM) still alerted because it's a new event... dedupe applies to unread same message.
await clear();
await as(OWNER, () => tryQ(`SELECT public.submit_business('${id}')`));
await as(OWNER, () => tryQ(`SELECT 1`));
ok("resubmission alerts admins again", (await notes(ADM, "business_admin")).length === 1);
await db.exec(`UPDATE public.businesses SET approval_status = approval_status WHERE id = '${id}'`);
await db.exec(`SELECT private.notify_business_admins('A business is waiting to be checked: Acme Motors')`);
ok("duplicate unread alert within 6 hours isn't repeated", (await notes(ADM, "business_admin")).length === 1);

// Approve -> owner told it's live.
await clear();
await as(ADM, async () => { const r = await tryQ(`SELECT public.admin_review_business('${id}', 'approved')`); ok("admin approves", !r.error, r.error); });
o = await notes(OWNER, "business_update");
ok("owner told the business is live", o.length === 1 && /approved and live/.test(o[0].message) && o[0].action_url === `/businesses/${id}`, JSON.stringify(o));
ok("admins not alerted about an approval", (await notes(ADM2, "business_admin")).length === 0);

// Review by a member -> owner gets business_review with reviewer as actor.
await clear();
await as(R(1), async () => { const r = await tryQ(`INSERT INTO public.business_reviews (business_id, user_id, rating, body) VALUES ('${id}', '${R(1)}', 5, 'Great service') RETURNING id`); ok("member leaves a review", !r.error, r.error); });
o = await notes(OWNER, "business_review");
ok("owner told about the new review", o.length === 1 && o[0].message === "left a 5-star review on Acme Motors" && o[0].actor_id === R(1), JSON.stringify(o));

// Reports -> admins alerted without reporter details.
await clear();
await as(R(2), async () => { const r = await tryQ(`INSERT INTO public.business_reports (business_id, reporter_id, reason) VALUES ('${id}', '${R(2)}', 'scam')`); ok("member reports business", !r.error, r.error); });
a1 = await notes(ADM, "business_admin");
ok("admins alerted about a report", a1.length === 1 && /reported: Acme Motors/.test(a1[0].message), JSON.stringify(a1));
ok("report alert doesn't include reporter or reason", !/rev2|scam/.test(a1[0]?.message ?? ""));
ok("owner isn't told who reported them", (await notes(OWNER)).length === 0);

// Edits to a live business -> admin alert; decision -> owner.
await clear();
let revId;
await as(OWNER, async () => {
  const r = await tryQ(`SELECT public.submit_business_revision('${id}', '{"description":"Servicing, MOT prep and diagnostics in Cheltenham."}'::jsonb) AS id`);
  revId = r.rows?.[0]?.id; ok("owner submits an edit", !!revId, r.error);
});
ok("admins alerted about the edit", (await notes(ADM, "business_admin")).some((n) => /Changes to a business/.test(n.message)));
await as(ADM, async () => { const r = await tryQ(`SELECT public.admin_review_revision('${revId}', 'rejected', 'Keep it about your own services')`); ok("admin rejects the edit", !r.error, r.error); });
o = await notes(OWNER, "business_update");
ok("owner told the edit wasn't approved, with reason", o.length === 1 && /weren't approved: Keep it about/.test(o[0].message), JSON.stringify(o));

// Suspension on and off.
await clear();
await as(ADM, () => tryQ(`SELECT public.set_business_suspended('${id}', true, 'Under investigation')`));
o = await notes(OWNER, "business_update");
ok("owner told the business is hidden", o.length === 1 && /hidden while we look into it/.test(o[0].message), JSON.stringify(o));
ok("suspension message doesn't quote the internal reason", !/Under investigation/.test(o[0]?.message ?? ""));
await as(ADM, () => tryQ(`SELECT public.set_business_suspended('${id}', false)`));
o = await notes(OWNER, "business_update");
ok("owner told it's visible again", o.length === 2 && /visible on RevMate again/.test(o[1].message), JSON.stringify(o));

// Upgrade request and decision.
await clear();
await as(OWNER, async () => { const r = await tryQ(`SELECT public.request_business_tier('${id}')`); ok("owner asks to upgrade", !r.error, r.error); });
ok("admins alerted about the upgrade", (await notes(ADM, "business_admin")).some((n) => /asked to upgrade/.test(n.message)));
const tr = (await db.query(`SELECT id FROM public.business_tier_requests WHERE business_id = '${id}' AND status = 'pending'`)).rows[0]?.id;
await as(ADM, async () => { const r = await tryQ(`SELECT public.admin_review_tier_request('${tr}', 'approved')`); ok("admin approves upgrade", !r.error, r.error); });
ok("owner told about the upgrade", (await notes(OWNER, "business_update")).some((n) => /upgraded to a full business page/.test(n.message)));

// Rejection then appeal of the business itself.
await clear();
let id2;
await as(OWNER, async () => {
  id2 = (await tryQ(`INSERT INTO public.businesses (name, category, description, town, owner_user_id, status, approval_status, tier)
    VALUES ('Acme Valeting', 'detailing', 'Hand wash and valet in Cheltenham, mobile available.', 'Cheltenham', '${OWNER}', 'draft', 'draft', 'listing') RETURNING id`)).rows?.[0]?.id;
  await tryQ(`SELECT public.submit_business('${id2}')`);
});
await as(ADM, () => tryQ(`SELECT public.admin_review_business('${id2}', 'rejected', 'Not enough detail')`));
o = await notes(OWNER, "business_update");
ok("owner told it wasn't approved, with appeal hint", o.length === 1 && /wasn't approved: Not enough detail.*appeal/.test(o[0].message), JSON.stringify(o));
await clear();
await as(OWNER, async () => { const r = await tryQ(`SELECT public.appeal_business('${id2}', 'We have added photos and our full address now')`); ok("owner appeals", !r.error, r.error); });
ok("admins alerted about the appeal", (await notes(ADM, "business_admin")).some((n) => /appealed a decision: Acme Valeting/.test(n.message)));

// A notification problem never blocks the action.
await db.exec(`DELETE FROM public.notifications; ALTER TABLE public.notifications DROP CONSTRAINT notifications_kind_check; ALTER TABLE public.notifications ADD CONSTRAINT notifications_kind_check CHECK (kind = 'nothing')`);
await as(ADM, async () => { const r = await tryQ(`SELECT public.admin_review_business('${id2}', 'approved')`); ok("approval still works if notifications fail", !r.error, r.error); });
ok("business approved despite failed notification", (await one(`SELECT approval_status FROM public.businesses WHERE id = '${id2}'`)).approval_status === "approved");

// Members can't call the helpers.
await as(R(3), async () => {
  const r = await tryQ(`SELECT private.notify_business_admins('spam')`);
  ok("members can't send admin alerts directly", !!r.error);
  const r2 = await tryQ(`SELECT private.notify_business_owner('${id}', 'business_update', 'fake', '/')`);
  ok("members can't send owner notices directly", !!r2.error);
});

// Rollback.
await db.exec(fs.readFileSync(MIG + "0093_business_notifications_down.sql", "utf8"));
const trig = (await one(`SELECT count(*)::int n FROM pg_trigger WHERE tgname LIKE 'notify_business%'`)).n;
ok("rollback removes the triggers", trig === 0);
await db.exec(`ALTER TABLE public.notifications DROP CONSTRAINT notifications_kind_check`);
await db.exec(fs.readFileSync(MIG + "0093_business_notifications.sql", "utf8"));
ok("re-applies cleanly after rollback", (await one("SELECT public.business_notifications_ready() AS r")).r === true);

console.log(failures ? `\n${failures} FAILED` : "\nALL PASSED");
process.exit(failures ? 1 : 0);
