import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";

// Fixture-only check of 0106_admin_analytics.sql on an in-memory Postgres.
const A = "00000000-0000-0000-0000-00000000000a"; // admin
const B = "00000000-0000-0000-0000-00000000000b";
const T1 = "10000000-0000-0000-0000-000000000001";
const T2 = "10000000-0000-0000-0000-000000000002";

async function setup() {
  const db = new PGlite();
  await db.exec(`
    CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;
    CREATE SCHEMA auth; CREATE SCHEMA private;
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$ SELECT nullif(current_setting('t.uid', true), '')::uuid $$;
    CREATE FUNCTION private.is_revmate_admin(u uuid) RETURNS boolean LANGUAGE sql AS $$ SELECT u = '${A}'::uuid $$;
    CREATE FUNCTION private.uk_today() RETURNS date LANGUAGE sql AS $$ SELECT (now() AT TIME ZONE 'Europe/London')::date $$;
    CREATE FUNCTION private.campaign_label(v text) RETURNS text LANGUAGE sql IMMUTABLE AS $$
      SELECT CASE WHEN lower(btrim(v)) ~ '^[a-z0-9_.-]{1,40}$' THEN lower(btrim(v)) END $$;
    CREATE TYPE public.post_audience AS ENUM ('public', 'friends');
    CREATE TYPE public.post_category AS ENUM ('showcase', 'question');
    CREATE TABLE public.profiles (user_id uuid PRIMARY KEY, created_at timestamptz DEFAULT now(), last_active_on date);
    CREATE TABLE public.signup_sources (user_id uuid, campaign text, source text, medium text, landing text);
    CREATE TABLE public.invites (invitee_id uuid PRIMARY KEY, inviter_id uuid);
    CREATE TABLE public.garage_cars (user_id uuid, created_at timestamptz DEFAULT now());
    CREATE TABLE public.listings (id serial, user_id uuid, title text, status text, created_at timestamptz DEFAULT now());
    CREATE TABLE public.posts (id serial, user_id uuid, body text, category public.post_category,
      audience public.post_audience DEFAULT 'public', group_id uuid, likes_count int DEFAULT 0,
      comments_count int DEFAULT 0, created_at timestamptz DEFAULT now());
    CREATE TABLE public.post_comments (created_at timestamptz DEFAULT now());
    CREATE TABLE public.post_likes (created_at timestamptz DEFAULT now());
    CREATE TABLE public.messages (sender_id uuid, body text, created_at timestamptz DEFAULT now());
    CREATE TABLE public.swap_deals (created_at timestamptz DEFAULT now());
    CREATE TABLE public.listing_offers (created_at timestamptz DEFAULT now());
    CREATE TABLE public.listing_views (listing_id int, viewer_id uuid, viewed_on date DEFAULT current_date);
    CREATE TABLE public.content_shares (day date DEFAULT current_date);
    CREATE TABLE public.campaign_visits (day date, campaign text, source text, visits int);
    CREATE TABLE public.app_feedback (created_at timestamptz DEFAULT now());
    INSERT INTO public.profiles VALUES ('${A}', now() - interval '100 days', current_date - 3),
      ('${B}', now() - interval '2 days', current_date - 2);
    INSERT INTO public.signup_sources VALUES ('${B}', 'swap-free', 'tiktok', 'paid', '/swap-free');
    INSERT INTO public.garage_cars (user_id) VALUES ('${B}');
    INSERT INTO public.listings (user_id, title, status) VALUES ('${B}', '2019 BMW 320i', 'active');
    INSERT INTO public.listing_views (listing_id) VALUES (1), (1);
    INSERT INTO public.messages (sender_id, body) VALUES ('${B}', 'secret words');
    INSERT INTO public.posts (user_id, body, category, likes_count) VALUES ('${B}', 'My car', 'showcase', 3);
  `);
  const sql = readFileSync("drizzle/migrations/0106_admin_analytics.sql", "utf8");
  await db.exec(sql);
  await db.exec(sql); // safe to re-run
  return db;
}

describe("admin_analytics", () => {
  test("counts visits, pages and sources with no personal data", async () => {
    const db = await setup();
    // A guest from TikTok views 3 pages; a member views 1 and sends heartbeats.
    await db.exec(`SET t.uid = ''`);
    await db.query(`SELECT public.record_page_view('${T1}', 'swaps', 'tiktok', true)`);
    await db.query(`SELECT public.record_page_view('${T1}', 'listing', 'ignored', true)`);
    await db.query(`SELECT public.record_page_view('${T1}', 'signup', 'tiktok', true)`);
    await db.exec(`SET t.uid = '${B}'`);
    await db.query(`SELECT public.record_page_view('${T2}', 'home', 'direct', true)`);
    await db.query(`SELECT public.record_page_view('${T2}', 'home', 'direct', false)`);
    // Admin pages, bad areas and heartbeats without a visit are ignored.
    await db.query(`SELECT public.record_page_view('${T2}', 'admin', 'direct', true)`);
    await db.query(`SELECT public.record_page_view('${T2}', 'Home; drop', 'direct', true)`);
    await db.query(
      `SELECT public.record_page_view('20000000-0000-0000-0000-000000000000', 'home', 'x', false)`,
    );
    // Members opening the app are counted per day.
    await db.exec(`SET revmate.counter_update = 'on'`);
    await db.exec(
      `UPDATE public.profiles SET last_active_on = private.uk_today() WHERE user_id = '${B}'`,
    );
    await db.exec(
      `UPDATE public.profiles SET last_active_on = private.uk_today() WHERE user_id = '${B}'`,
    );

    await db.exec(`SET t.uid = '${A}'`);
    const out = (
      await db.query<{ a: Record<string, any> }>(`SELECT public.admin_analytics(7) AS a`)
    ).rows[0]!.a;
    expect(out.live.total).toBe(2);
    expect(out.live.members).toBe(1);
    expect(out.kpis.visitors).toEqual([2, 0]);
    expect(out.kpis.guest_visitors).toEqual([1, 0]);
    expect(out.kpis.page_views).toEqual([4, 0]);
    expect(out.kpis.signups).toEqual([1, 0]);
    expect(out.kpis.active_members[0]).toBe(1);
    expect(out.kpis.advert_views).toEqual([2, 0]);
    const tiktok = out.sources.find((s: any) => s.source === "tiktok");
    expect(tiktok).toMatchObject({
      visitors: 1,
      pages: 3,
      one_page: 0,
      signups: 1,
      cars: 1,
      adverts: 1,
      posts: 1,
      messagers: 1,
    });
    expect(out.landings.find((l: any) => l.landing === "swaps").visitors).toBe(1);
    expect(out.funnel).toMatchObject({
      visitors: 1,
      signups: 1,
      cars: 1,
      adverts: 1,
      messagers: 1,
    });
    expect(out.daily).toHaveLength(7);
    expect(out.hours).toHaveLength(24);
    expect(out.top_adverts[0]).toMatchObject({ title: "2019 BMW 320i", views: 2 });
    expect(out.top_posts[0]).toMatchObject({ body: "My car", category: "showcase" });
    const text = JSON.stringify(out);
    expect(text).not.toContain("secret");
    expect(text).not.toContain(B);

    await db.exec(`SET t.uid = '${B}'`);
    await expect(db.query("SELECT public.admin_analytics(7)")).rejects.toThrow(/Admins only/);
    await db.exec(readFileSync("drizzle/migrations/0106_admin_analytics_down.sql", "utf8"));
  });

  test("0108: no testing visits, time on screen and time to join, no double counts", async () => {
    const db = await setup();
    await db.exec(`SET t.uid = ''`);
    await db.query(`SELECT public.record_page_view('${T2}', 'home', 'lovable', true)`);
    const t08 = readFileSync("drizzle/migrations/0108_analytics_timing.sql", "utf8");
    await db.exec(t08);
    await db.exec(t08); // safe to re-run
    // The old testing visit is gone, and new ones are ignored.
    expect((await db.query(`SELECT count(*)::int AS n FROM public.site_visits`)).rows[0]).toEqual({
      n: 0,
    });
    await db.query(`SELECT public.record_page_view('${T2}', 'home', 'lovable', true)`);
    expect((await db.query(`SELECT count(*)::int AS n FROM public.site_visits`)).rows[0]).toEqual({
      n: 0,
    });

    // A TikTok guest: lands on swaps, reads 40s, opens an advert, joins.
    await db.query(`SELECT public.record_page_view('${T1}', 'swaps', 'tiktok', true)`);
    await db.exec(
      `UPDATE public.site_visits SET first_seen = now() - interval '5 minutes', last_seen = now() - interval '40 seconds'`,
    );
    await db.query(`SELECT public.record_page_view('${T1}', 'listing', 'tiktok', true)`);
    // Back after 10 minutes in the background: not counted as time.
    await db.exec(`UPDATE public.site_visits SET last_seen = now() - interval '10 minutes'`);
    await db.query(`SELECT public.record_page_view('${T1}', 'sign-in', 'tiktok', true)`);
    await db.query(`SELECT public.mark_tab_joined('${T1}')`);
    await db.query(`SELECT public.mark_tab_joined('${T1}')`); // twice: still one
    // An old member signing in can't be counted as a join.
    await db.exec(`SET t.uid = '${A}'`);
    await db.query(`SELECT public.record_page_view('${T2}', 'home', 'direct', true)`);
    await db.query(`SELECT public.mark_tab_joined('${T2}')`);

    const out = (
      await db.query<{ a: Record<string, any> }>(`SELECT public.admin_analytics_timing(7) AS a`)
    ).rows[0]!.a;
    expect(Number(out.joins)).toBe(1);
    expect(Number(out.median_secs)).toBeGreaterThanOrEqual(299);
    expect(Number(out.median_secs)).toBeLessThan(320);
    expect(Number(out.median_pages)).toBe(3);
    expect(Number(out.buckets.m5_15)).toBe(1);
    expect(out.by_source[0]).toMatchObject({ source: "tiktok" });
    const swaps = out.areas.find((x: any) => x.area === "swaps");
    expect(Number(swaps.secs)).toBe(40);
    expect(out.areas.find((x: any) => x.area === "listing")).toBeUndefined();
    expect(JSON.stringify(out)).not.toContain(T1);

    await db.exec(`SET t.uid = '${B}'`);
    await expect(db.query("SELECT public.admin_analytics_timing(7)")).rejects.toThrow(
      /Admins only/,
    );
    await db.exec(readFileSync("drizzle/migrations/0108_analytics_timing_down.sql", "utf8"));
  });
});
