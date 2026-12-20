import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";

// Fixture-only check of 0105_admin_people.sql on an in-memory Postgres.
const A = "00000000-0000-0000-0000-00000000000a"; // admin
const B = "00000000-0000-0000-0000-00000000000b";

describe("admin_people_overview", () => {
  test("admins get counts, never message text; others are refused", async () => {
    const db = new PGlite();
    await db.exec(`
      CREATE ROLE anon; CREATE ROLE authenticated; CREATE SCHEMA auth; CREATE SCHEMA private;
      CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$ SELECT nullif(current_setting('t.uid', true), '')::uuid $$;
      CREATE FUNCTION private.is_revmate_admin(u uuid) RETURNS boolean LANGUAGE sql AS $$ SELECT u = '${A}'::uuid $$;
      CREATE TABLE auth.users (id uuid PRIMARY KEY, last_sign_in_at timestamptz);
      CREATE TABLE public.profiles (user_id uuid PRIMARY KEY, username text);
      CREATE TABLE public.signup_sources (user_id uuid, campaign text, source text, medium text, landing text);
      CREATE TABLE public.invites (invitee_id uuid, inviter_id uuid);
      CREATE TABLE public.garage_cars (user_id uuid, ownership_status text);
      CREATE TABLE public.listings (user_id uuid, status text);
      CREATE TABLE public.posts (user_id uuid);
      CREATE TABLE public.conversations (id serial, user_a uuid, user_b uuid);
      CREATE TABLE public.messages (sender_id uuid, body text, created_at timestamptz);
      INSERT INTO auth.users VALUES ('${A}', now()), ('${B}', now() - interval '3 days');
      INSERT INTO public.profiles VALUES ('${A}', '@boss'), ('${B}', '@jamie');
      INSERT INTO public.signup_sources VALUES ('${B}', 'swap-free', 'tiktok', 'paid', '/swap-free');
      INSERT INTO public.invites VALUES ('${B}', '${A}');
      INSERT INTO public.garage_cars VALUES ('${B}', 'current'), ('${B}', 'current'), ('${B}', 'previous');
      INSERT INTO public.listings VALUES ('${B}', 'active'), ('${B}', 'sold');
      INSERT INTO public.posts VALUES ('${B}');
      INSERT INTO public.conversations (user_a, user_b) VALUES ('${A}', '${B}');
      INSERT INTO public.messages VALUES ('${B}', 'secret words', now() - interval '1 day'),
        ('${B}', 'more secret', now() - interval '20 days'), ('${B}', 'old', now() - interval '90 days');
    `);
    const sql = readFileSync("drizzle/migrations/0105_admin_people.sql", "utf8");
    await db.exec(sql);
    await db.exec(sql);
    await db.exec(`SET t.uid = '${A}'`);
    const rows = (
      await db.query(`SELECT * FROM public.admin_people_overview() WHERE user_id = '${B}'`)
    ).rows as Record<string, unknown>[];
    const row = rows[0]!;
    expect(row).toMatchObject({
      source: "tiktok",
      campaign: "swap-free",
      landing: "/swap-free",
      invited_by: "@boss",
      garage_cars: 2,
      adverts_live: 1,
      posts: 1,
      chats: 1,
      messages_7d: 1,
      messages_30d: 2,
      messages_total: 3,
    });
    expect(JSON.stringify(rows)).not.toContain("secret");
    await db.exec(`SET t.uid = '${B}'`);
    await expect(db.query("SELECT * FROM public.admin_people_overview()")).rejects.toThrow(
      /Admins only/,
    );
    await db.exec(readFileSync("drizzle/migrations/0105_admin_people_down.sql", "utf8"));
  });
});
