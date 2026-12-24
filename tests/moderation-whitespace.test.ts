import { PGlite } from "@electric-sql/pglite";
import { describe, expect, test } from "bun:test";
import { readFileSync } from "fs";

// Disposable in-memory Postgres with synthetic content only.
const m = (f: string) => readFileSync(`${import.meta.dir}/../drizzle/migrations/${f}`, "utf8");
const s31 = m("0031_social_features.sql");
const start = s31.indexOf("CREATE OR REPLACE FUNCTION private.enforce_safe_post()");
const OLD = s31.slice(start, s31.indexOf("$$;", start) + 3);
const UP = m("0114_moderation_whitespace.sql");
const DOWN = m("0114_moderation_whitespace_down.sql");

async function freshDb() {
  const db = new PGlite();
  await db.exec(`
    CREATE ROLE anon; CREATE ROLE authenticated;
    CREATE SCHEMA private;
    CREATE TYPE public.protected_term_match AS ENUM ('word','phrase');
    CREATE TABLE public.protected_post_terms (id serial, term text NOT NULL,
      match_type public.protected_term_match NOT NULL DEFAULT 'phrase', active boolean NOT NULL DEFAULT true);
    CREATE TABLE public.posts (id serial, user_id uuid NOT NULL, body text NOT NULL, repost_of_id int,
      created_at timestamptz NOT NULL DEFAULT now());
    CREATE FUNCTION private.is_active_account(u uuid) RETURNS boolean LANGUAGE sql
      AS $$ SELECT u <> '00000000-0000-0000-0000-00000000dead' $$;
    INSERT INTO public.protected_post_terms (term, match_type)
      VALUES ('free money','phrase'), ('scam','word'), ('crypto  giveaway','phrase'), ('old term','phrase');
    UPDATE public.protected_post_terms SET active = false WHERE term = 'old term';
    ${OLD}
    CREATE TRIGGER enforce_safe_post BEFORE INSERT OR UPDATE OF body ON public.posts
      FOR EACH ROW EXECUTE FUNCTION private.enforce_safe_post();
  `);
  let n = 0;
  const uid = () => `00000000-0000-4000-8000-${String(++n).padStart(12, "0")}`;
  const post = async (body: string, user = uid(), repost: number | null = null) => {
    try {
      await db.query("INSERT INTO public.posts (user_id, body, repost_of_id) VALUES ($1, $2, $3)", [
        user,
        body,
        repost,
      ]);
      return "allowed";
    } catch (e) {
      return (e as Error).message;
    }
  };
  return { db, uid, post };
}

const BYPASSES: [string, string][] = [
  ["double space", "get free  money now"],
  ["tab", "get free\tmoney now"],
  ["new line", "get free\nmoney now"],
  ["non-breaking space", "get free\u00A0money now"],
  ["zero-width space", "get fr\u200Bee money now"],
  ["capitals and extra spaces", "GET FREE   MONEY"],
  ["term saved with a double space", "crypto giveaway today"],
];
const FINE: [string, string][] = [
  ["normal post", "My car's MOT is due next week"],
  ["multi-line post", "New wheels on.\n\nThoughts?"],
  ["word term inside a longer word", "scampi for tea"],
  ["backslash-s text", "path C:\\ss\\cars"],
  ["inactive term", "this is an old term"],
];

describe("Protect Posts whitespace bug (0114)", () => {
  test("the current function (0031) lets spaced-out blocked phrases through", async () => {
    const { post } = await freshDb();
    expect(await post("get free money now")).toContain("Protect Posts");
    for (const [, body] of BYPASSES.slice(0, 3)) expect(await post(body)).toBe("allowed");
  });

  test("after 0114: every spacing trick is blocked, normal posts still allowed", async () => {
    const { db, post } = await freshDb();
    await db.exec(UP);
    for (const [name, body] of BYPASSES)
      expect([name, await post(body)]).toEqual([name, expect.stringContaining("Protect Posts")]);
    expect(await post("total scam!")).toContain("Protect Posts");
    for (const [name, body] of FINE) expect([name, await post(body)]).toEqual([name, "allowed"]);
  });

  test("after 0114: repeat post with extra spaces is a duplicate; edits are re-checked", async () => {
    const { db, uid, post } = await freshDb();
    await db.exec(UP);
    const me = uid();
    expect(await post("Lovely day for a drive", me)).toBe("allowed");
    expect(await post("Lovely  day for a   drive ", me)).toContain("duplicate");
    expect(await post("Lovely day for a drive")).toBe("allowed"); // someone else may say it
    const other = uid();
    await post("clean text", other);
    const edit = await db
      .query("UPDATE public.posts SET body = 'free  money' WHERE user_id = $1", [other])
      .then(() => "allowed")
      .catch((e: Error) => e.message);
    expect(edit).toContain("Protect Posts");
  });

  test("after 0114: the other rules are unchanged", async () => {
    const { db, uid, post } = await freshDb();
    await db.exec(UP);
    expect(await post("hello", "00000000-0000-0000-0000-00000000dead")).toContain("cannot publish");
    const me = uid();
    for (let i = 0; i < 5; i++) expect(await post(`post number ${i}`, me)).toBe("allowed");
    expect(await post("post number 6", me)).toContain("Too many posts");
    const r = uid();
    expect(await post("", r, 1)).toBe("allowed");
    expect(await post("", r, 2)).toBe("allowed"); // empty repost captions aren't duplicates
  });

  test("rollback restores the exact 0031 function and removes the helper; both re-runnable", async () => {
    const { db } = await freshDb();
    const before = (
      await db.query<{ d: string }>(
        "SELECT pg_get_functiondef('private.enforce_safe_post()'::regprocedure) AS d",
      )
    ).rows[0]!.d;
    await db.exec(UP);
    await db.exec(UP);
    await db.exec(DOWN);
    await db.exec(DOWN);
    const after = (
      await db.query<{ d: string }>(
        "SELECT pg_get_functiondef('private.enforce_safe_post()'::regprocedure) AS d",
      )
    ).rows[0]!.d;
    expect(after).toBe(before);
    expect(
      (await db.query("SELECT 1 FROM pg_proc WHERE proname = 'normalize_post_text'")).rows.length,
    ).toBe(0);
  });

  test("the helper isn't callable by app users", async () => {
    const { db } = await freshDb();
    await db.exec(UP);
    const rows = await db.query(
      "SELECT grantee FROM information_schema.routine_privileges WHERE routine_name = 'normalize_post_text' AND grantee IN ('anon','authenticated','PUBLIC')",
    );
    expect(rows.rows.length).toBe(0);
  });
});
