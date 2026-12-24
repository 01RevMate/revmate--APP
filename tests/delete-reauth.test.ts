import { PGlite } from "@electric-sql/pglite";
import { describe, expect, test } from "bun:test";
import { readFileSync } from "fs";

// Disposable in-memory Postgres; fake member, nothing real is deleted.
const m = (f: string) => readFileSync(`${import.meta.dir}/../drizzle/migrations/${f}`, "utf8");
const s40 = m("0040_age_and_consent.sql");
const at = s40.indexOf("CREATE OR REPLACE FUNCTION public.delete_my_account()");
const OLD = s40.slice(at, s40.indexOf("END; $$;", at) + 8);
const UP = m("0115_delete_reauth.sql");
const DOWN = m("0115_delete_reauth_down.sql");
const ME = "00000000-0000-4000-8000-00000000000e";

async function freshDb() {
  const db = new PGlite();
  await db.exec(`
    CREATE ROLE anon; CREATE ROLE authenticated;
    CREATE SCHEMA private; CREATE SCHEMA auth;
    CREATE FUNCTION auth.jwt() RETURNS jsonb LANGUAGE sql STABLE
      AS $$ SELECT coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb $$;
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE
      AS $$ SELECT nullif(auth.jwt()->>'sub', '')::uuid $$;
    CREATE TABLE public.deleted (uid uuid);
    CREATE FUNCTION private.delete_account(uid uuid) RETURNS void LANGUAGE sql
      AS $$ INSERT INTO public.deleted VALUES (uid) $$;
    ${OLD}
    REVOKE ALL ON FUNCTION public.delete_my_account() FROM PUBLIC, anon;
    GRANT EXECUTE ON FUNCTION public.delete_my_account() TO authenticated;
  `);
  const now = Math.floor(Date.now() / 1000);
  const as = async (claims: object | null) => {
    await db.query("SELECT set_config('request.jwt.claims', $1, false)", [
      claims ? JSON.stringify(claims) : "",
    ]);
    try {
      await db.query("SELECT public.delete_my_account()");
      return "deleted";
    } catch (e) {
      return (e as Error).message;
    }
  };
  const deletedCount = async () =>
    Number(
      (await db.query<{ n: number }>("SELECT count(*)::int AS n FROM public.deleted")).rows[0]!.n,
    );
  return { db, now, as, deletedCount };
}
const amr = (method: string, ageS: number, now: number) => ({
  sub: ME,
  amr: [{ method, timestamp: now - ageS }],
});

describe("delete_my_account needs a recent sign-in (0115)", () => {
  test("before 0115: an old session could delete", async () => {
    const { as, now } = await freshDb();
    expect(await as(amr("password", 3 * 86400, now))).toBe("deleted");
  });

  const cases: [string, (now: number) => object | null, boolean][] = [
    ["password sign-in 1 minute ago", (n) => amr("password", 60, n), true],
    ["Google (oauth) sign-in 2 minutes ago", (n) => amr("oauth", 120, n), true],
    // Fail closed: only password and Google (oauth) count.
    ["email code/link (otp) 5 minutes ago, not offered", (n) => amr("otp", 300, n), false],
    ["magic link 1 minute ago, not offered", (n) => amr("magiclink", 60, n), false],
    ["password-reset (recovery) link 1 minute ago", (n) => amr("recovery", 60, n), false],
    ["invite link 1 minute ago", (n) => amr("invite", 60, n), false],
    ["sign-up confirmation 1 minute ago", (n) => amr("email/signup", 60, n), false],
    ["email change 1 minute ago", (n) => amr("email_change", 60, n), false],
    ["unknown future method 1 minute ago", (n) => amr("passkey_v9", 60, n), false],
    ["method in different case (PASSWORD)", (n) => amr("PASSWORD", 60, n), false],
    ["method missing", (n) => ({ sub: ME, amr: [{ timestamp: n - 60 }] }), false],
    [
      "refreshed just now (fresh iat/exp) but signed in 2 hours ago",
      (n) => ({
        sub: ME,
        iat: n - 5,
        exp: n + 3600,
        amr: [
          { method: "oauth", timestamp: n - 7200 },
          { method: "token_refresh", timestamp: n - 5 },
        ],
      }),
      false,
    ],
    ["sign-in 14 minutes ago", (n) => amr("password", 14 * 60, n), true],
    ["sign-in 16 minutes ago", (n) => amr("password", 16 * 60, n), false],
    [
      "3-day-old session (refreshed since)",
      (n) => ({
        sub: ME,
        amr: [
          { method: "password", timestamp: n - 3 * 86400 },
          { method: "token_refresh", timestamp: n - 10 },
        ],
      }),
      false,
    ],
    ["only a refresh entry", (n) => amr("token_refresh", 10, n), false],
    ["anonymous sign-in", (n) => amr("anonymous", 10, n), false],
    ["no amr in token", () => ({ sub: ME }), false],
    ["amr not a list", () => ({ sub: ME, amr: "password" }), false],
    [
      "garbage timestamp",
      () => ({ sub: ME, amr: [{ method: "password", timestamp: "soon" }] }),
      false,
    ],
    ["timestamp far in the future", (n) => amr("password", -3600, n), false],
    [
      "old sign-in plus a fresh one (re-confirmed)",
      (n) => ({
        sub: ME,
        amr: [
          { method: "password", timestamp: n - 86400 },
          { method: "oauth", timestamp: n - 30 },
        ],
      }),
      true,
    ],
  ];
  for (const [name, claims, ok] of cases) {
    test(`${name} → ${ok ? "deleted" : "refused"}`, async () => {
      const { db, as, now, deletedCount } = await freshDb();
      await db.exec(UP);
      const r = await as(claims(now));
      if (ok) expect(r).toBe("deleted");
      else expect(r).toContain("REAUTH_REQUIRED");
      expect(await deletedCount()).toBe(ok ? 1 : 0);
    });
  }

  test("not signed in → refused as before", async () => {
    const { db, as } = await freshDb();
    await db.exec(UP);
    expect(await as(null)).toContain("Sign in to delete");
  });

  test("permissions: members can call it, visitors can't, nobody can call the helper", async () => {
    const { db } = await freshDb();
    await db.exec(UP);
    const can = async (role: string, fn: string) =>
      (
        await db.query<{ ok: boolean }>(
          `SELECT has_function_privilege('${role}', '${fn}', 'EXECUTE') AS ok`,
        )
      ).rows[0]!.ok;
    expect(await can("authenticated", "public.delete_my_account()")).toBe(true);
    expect(await can("anon", "public.delete_my_account()")).toBe(false);
    expect(await can("authenticated", "private.signed_in_recently(integer)")).toBe(false);
    expect(await can("anon", "private.signed_in_recently(integer)")).toBe(false);
  });

  test("rollback restores the exact 0040 function; both directions re-runnable", async () => {
    const { db } = await freshDb();
    const def = async () =>
      (
        await db.query<{ d: string }>(
          "SELECT pg_get_functiondef('public.delete_my_account()'::regprocedure) AS d",
        )
      ).rows[0]!.d;
    const before = await def();
    await db.exec(UP);
    await db.exec(UP);
    await db.exec(DOWN);
    await db.exec(DOWN);
    expect(await def()).toBe(before);
    expect(
      (await db.query("SELECT 1 FROM pg_proc WHERE proname = 'signed_in_recently'")).rows.length,
    ).toBe(0);
  });
});

describe("delete_my_account(p_expected_user): same signed identity (0115)", () => {
  const OTHER = "00000000-0000-4000-8000-0000000000ff";
  const call = async (claims: object, expected: string | null) => {
    const ctx = await freshDb();
    await ctx.db.exec(UP);
    await ctx.db.query("SELECT set_config('request.jwt.claims', $1, false)", [
      JSON.stringify(claims),
    ]);
    let r = "deleted";
    try {
      await ctx.db.query("SELECT public.delete_my_account($1::uuid)", [expected]);
    } catch (e) {
      r = (e as Error).message;
    }
    return { r, n: await ctx.deletedCount() };
  };
  const now = () => Math.floor(Date.now() / 1000);

  test("fresh sign-in, same account → deleted", async () => {
    expect(await call(amr("password", 60, now()), ME)).toEqual({ r: "deleted", n: 1 });
  });
  test("fresh Google sign-in to a different account → refused, nothing deleted", async () => {
    const { r, n } = await call(amr("oauth", 30, now()), OTHER);
    expect(r).toContain("IDENTITY_MISMATCH");
    expect(n).toBe(0);
  });
  test("expected user missing → refused", async () => {
    const { r, n } = await call(amr("password", 30, now()), null);
    expect(r).toContain("IDENTITY_MISMATCH");
    expect(n).toBe(0);
  });
  test("same account but stale sign-in → reauth needed", async () => {
    const { r, n } = await call(amr("password", 3600, now()), ME);
    expect(r).toContain("REAUTH_REQUIRED");
    expect(n).toBe(0);
  });
  test("same account, unknown method → reauth needed", async () => {
    const { r, n } = await call(amr("web3", 10, now()), ME);
    expect(r).toContain("REAUTH_REQUIRED");
    expect(n).toBe(0);
  });
  test("permissions: members only; rollback removes it", async () => {
    const { db } = await freshDb();
    await db.exec(UP);
    const can = async (role: string) =>
      (
        await db.query<{ ok: boolean }>(
          `SELECT has_function_privilege('${role}', 'public.delete_my_account(uuid)', 'EXECUTE') AS ok`,
        )
      ).rows[0]!.ok;
    expect(await can("authenticated")).toBe(true);
    expect(await can("anon")).toBe(false);
    await db.exec(DOWN);
    expect(
      (await db.query("SELECT 1 FROM pg_proc WHERE proname = 'delete_my_account' AND pronargs = 1"))
        .rows.length,
    ).toBe(0);
  });
});
