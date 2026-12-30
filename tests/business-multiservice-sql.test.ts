import { test, expect } from "bun:test";
import { PGlite } from "@electric-sql/pglite";
import { readFile } from "node:fs/promises";
test("multi-service RPC preserves coverage, privacy, trust, pagination and rollback", async () => {
  const db = new PGlite();
  try {
    await db.exec(`
 CREATE ROLE anon; CREATE ROLE authenticated;
 CREATE TABLE public.businesses(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name text NOT NULL, category text NOT NULL,
 description text DEFAULT '', town text, postcode_district text, logo_url text, verified boolean DEFAULT false,
 rating_avg numeric DEFAULT 0, reviews_count integer DEFAULT 0, rating_score numeric DEFAULT 0,
 trust_level text DEFAULT 'new', service_mode text DEFAULT 'premises', serves_nationwide boolean DEFAULT false,
 promoted_until timestamptz, covers_areas text[] DEFAULT '{}', excluded_areas text[] DEFAULT '{}',
 opening_hours jsonb DEFAULT '{}', services text[] DEFAULT '{}', phone text, website text, booking_url text,
 coverage_url text, address text, status text DEFAULT 'active', created_at timestamptz DEFAULT now()
 );
 CREATE TABLE public.business_photos(business_id uuid, url text, source text, review_status text, position int, created_at timestamptz DEFAULT now());
 ALTER TABLE public.businesses ENABLE ROW LEVEL SECURITY;
 CREATE POLICY published_business ON public.businesses FOR SELECT USING(status='active');
 ALTER TABLE public.business_photos ENABLE ROW LEVEL SECURITY;
 CREATE POLICY published_photo ON public.business_photos FOR SELECT USING(review_status='approved');
 GRANT SELECT ON public.businesses, public.business_photos TO anon,authenticated;
 INSERT INTO businesses(name,category,postcode_district,services,logo_url) VALUES
 ('Coding local','tuning','LA3',ARRAY['BMW coding','Diagnostics','CarPlay retrofit'],'https://example.test/logo.png'),
 ('Primary local','diagnostics','LA3',ARRAY[]::text[],NULL),
 ('Far coding','tuning','AB1',ARRAY['Coding'],NULL),
 ('Unrelated local','tuning','LA3',ARRAY['Remapping'],NULL),
 ('Negated service','tuning','LA3',ARRAY['No diagnostics'],NULL),
 ('Private draft','tuning','LA3',ARRAY['Diagnostics'],NULL);
 UPDATE businesses SET status='suspended' WHERE name='Private draft';
 INSERT INTO businesses(name,category,service_mode,covers_areas,excluded_areas,services,address) VALUES
 ('Mobile covers','tuning','mobile',ARRAY['LA3'],ARRAY[]::text[],ARRAY['Diagnostics'],'PRIVATE MOBILE ADDRESS'),
 ('Mobile excluded','tuning','mobile',ARRAY['LA'],ARRAY['LA3'],ARRAY['Diagnostics'],'PRIVATE EXCLUDED ADDRESS');
 INSERT INTO businesses(name,category,services,serves_nationwide) VALUES ('UK coding','tuning',ARRAY['Coding'],true);
 INSERT INTO business_photos(business_id,url,source,review_status,position)
 SELECT id,'https://example.test/gallery.png','business','approved',0 FROM businesses WHERE name='Coding local';
 `);
    const migration = await readFile("drizzle/migrations/0118_business_multiservice.sql", "utf8");
    await db.exec(migration);
    await db.exec("SET ROLE anon");
    const rows = (
      await db.query<{
        name: string;
        address: string | null;
        total_count: bigint;
        logo_url: string | null;
        photo_url: string | null;
      }>(
        "SELECT name,address,total_count,logo_url,photo_url FROM public.search_businesses_v2(p_categories=>ARRAY['diagnostics'], p_area=>'LA3')",
      )
    ).rows;
    expect(rows.map((r) => r.name).sort()).toEqual([
      "Coding local",
      "Mobile covers",
      "Primary local",
    ]);
    expect(rows[2]?.name).toBe("Mobile covers");
    expect(rows.find((r) => r.name === "Mobile covers")?.address).toBeNull();
    expect(rows.find((r) => r.name === "Coding local")?.logo_url).toBe(
      "https://example.test/logo.png",
    );
    expect(rows.every((r) => Number(r.total_count) === 3)).toBe(true);
    const audio = (
      await db.query<{ name: string }>(
        "SELECT name FROM public.search_businesses_v2(p_categories=>ARRAY['car_audio'],p_area=>'LA3')",
      )
    ).rows;
    expect(audio.map((r) => r.name)).toEqual(["Coding local"]);
    const coding = (
      await db.query<{ name: string }>(
        "SELECT name FROM public.search_businesses_v2(p_query=>'coding',p_intent=>ARRAY['auto_electrician'],p_area=>'LA3')",
      )
    ).rows;
    expect(coding.map((r) => r.name)).toContain("Coding local");
    const page = (
      await db.query(
        "SELECT name FROM public.search_businesses_v2(p_categories=>ARRAY['diagnostics'],p_area=>'LA3',p_limit=>1,p_offset=>1)",
      )
    ).rows;
    expect(page).toHaveLength(1);
    await db.exec("RESET ROLE");
    await db.exec(await readFile("drizzle/migrations/0118_business_multiservice_down.sql", "utf8"));
    await db.exec("SET ROLE anon");
    const rolled = (
      await db.query<{ name: string }>(
        "SELECT name FROM public.search_businesses_v2(p_categories=>ARRAY['diagnostics'],p_area=>'LA3')",
      )
    ).rows;
    expect(rolled.map((r) => r.name)).toEqual(["Primary local"]);
    const retained = (
      await db.query<{ services: string[] }>(
        "SELECT services FROM businesses WHERE name='Coding local'",
      )
    ).rows[0];
    expect(retained!.services).toEqual(["BMW coding", "Diagnostics", "CarPlay retrofit"]);
  } finally {
    await db.close();
  }
}, 30000);
