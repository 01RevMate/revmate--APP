import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";

// Fixture-only check of 0107_advert_steps.sql on an in-memory Postgres.
const A = "00000000-0000-0000-0000-00000000000a"; // admin
const B = "00000000-0000-0000-0000-00000000000b";

describe("advert steps", () => {
  test("counts steps anonymously; only admins can read them", async () => {
    const db = new PGlite();
    await db.exec(`
      CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;
      CREATE SCHEMA auth; CREATE SCHEMA private;
      CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$ SELECT nullif(current_setting('t.uid', true), '')::uuid $$;
      CREATE FUNCTION private.is_revmate_admin(u uuid) RETURNS boolean LANGUAGE sql AS $$ SELECT u = '${A}'::uuid $$;
      CREATE FUNCTION private.campaign_label(v text) RETURNS text LANGUAGE sql IMMUTABLE AS $$
        SELECT CASE WHEN lower(btrim(v)) ~ '^[a-z0-9_.-]{1,40}$' THEN lower(btrim(v)) END $$;
      CREATE TABLE public.site_visits (day date);
      INSERT INTO public.site_visits VALUES (current_date - 2);
    `);
    const sql = readFileSync("drizzle/migrations/0107_advert_steps.sql", "utf8");
    await db.exec(sql);
    await db.exec(sql);
    await db.exec(`SET t.uid = ''`);
    await db.query(`SELECT public.record_advert_step('view', 'none', 'tiktok')`);
    await db.query(`SELECT public.record_advert_step('view', 'none', 'tiktok')`);
    await db.query(`SELECT public.record_advert_step('tap', 'swap', 'tiktok')`);
    await db.query(`SELECT public.record_advert_step('asked_to_join', 'swap', 'tiktok')`);
    await db.query(`SELECT public.record_advert_step('hack', 'swap', 'tiktok')`); // ignored
    await db.query(`SELECT public.record_advert_step('tap', 'weird', 'Bad Source!')`); // cleaned
    await db.exec(`SET t.uid = '${B}'`);
    await db.query(`SELECT public.record_advert_step('back_after_join', 'swap', 'tiktok')`);
    await db.query(`SELECT public.record_advert_step('sent', 'swap', 'tiktok')`);
    await expect(db.query(`SELECT public.admin_advert_steps(7)`)).rejects.toThrow(/Admins only/);

    await db.exec(`SET t.uid = '${A}'`);
    const out = (await db.query<{ j: any }>(`SELECT public.admin_advert_steps(7) AS j`)).rows[0]!.j;
    const get = (step: string, action: string, source = "tiktok") =>
      out.rows.find((r: any) => r.step === step && r.action === action && r.source === source)?.n ?? 0;
    expect(get("view", "none")).toBe(2);
    expect(get("tap", "swap")).toBe(1);
    expect(get("back_after_join", "swap")).toBe(1);
    expect(get("sent", "swap")).toBe(1);
    expect(get("tap", "none", "direct")).toBe(1);
    expect(out.rows.some((r: any) => r.step === "hack")).toBe(false);
    expect(out.rows.find((r: any) => r.step === "sent").member).toBe(true);
    expect(out.visits_since).toBeTruthy();
    expect(out.steps_since).toBeTruthy();
    await db.exec(readFileSync("drizzle/migrations/0107_advert_steps_down.sql", "utf8"));
  });
});
