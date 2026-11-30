import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";

// Isolated PostgreSQL test: no live member accounts or records are created.
const db = new PGlite();
await db.exec(`
  CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role BYPASSRLS;
  CREATE SCHEMA auth;
  CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$
    SELECT nullif(current_setting('request.jwt.claim.sub',true),'')::uuid
  $$;
  GRANT USAGE ON SCHEMA public, auth TO anon, authenticated;
  CREATE TABLE public.profiles(user_id uuid PRIMARY KEY);
  CREATE TABLE public.swap_deals(id uuid PRIMARY KEY);
`);
const original = await readFile("drizzle/migrations/0084_swap_deals.sql", "utf8");
const ratingsSql = original.split("CREATE TABLE public.swap_ratings (")[1]?.split("ALTER TABLE public.notifications")[0];
assert.ok(ratingsSql, "The original ratings schema must exist");
await db.exec(`CREATE TABLE public.swap_ratings (${ratingsSql}`);
await db.exec(await readFile("drizzle/migrations/0085_private_swap_ratings.sql", "utf8"));
const author = "00000000-0000-0000-0000-000000000001";
const recipient = "00000000-0000-0000-0000-000000000002";
const outsider = "00000000-0000-0000-0000-000000000003";
await db.exec(`
  INSERT INTO public.profiles VALUES ('${author}'), ('${recipient}'), ('${outsider}');
  INSERT INTO public.swap_deals VALUES ('00000000-0000-0000-0000-000000000004');
  INSERT INTO public.swap_ratings(deal_id,rater_id,rated_id,rating,body)
  VALUES ('00000000-0000-0000-0000-000000000004','${author}','${recipient}',5,'Smooth handover');
`);
async function as(user, role = "authenticated") {
  await db.exec(`RESET ROLE; SELECT set_config('request.jwt.claim.sub','${user}',false); SET ROLE ${role};`);
  return db.query("SELECT rating,body FROM public.swap_ratings");
}
assert.deepEqual((await as(author)).rows, [{ rating: 5, body: "Smooth handover" }]);
assert.deepEqual((await as(recipient)).rows, [{ rating: 5, body: "Smooth handover" }]);
assert.equal((await as(outsider)).rows.length, 0);
assert.equal((await as("")).rows.length, 0);
await assert.rejects(() => as("", "anon"), /permission denied/);
await as(author);
await assert.rejects(() => db.exec("UPDATE public.swap_ratings SET rating=1"), /permission denied/);
await db.exec("RESET ROLE");
assert.equal((await db.query("SELECT count(*)::int AS count FROM public.swap_ratings")).rows[0]?.count, 1);
await db.close();
console.log("Swap rating privacy: author/recipient allowed; outsiders/anonymous denied; writes and records unchanged.");