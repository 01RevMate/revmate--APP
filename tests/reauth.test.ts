import { beforeEach, describe, expect, test } from "bun:test";
import { readFileSync } from "fs";
import {
  FRESH_SIGN_IN_METHODS,
  hasPassword,
  identityProblem,
  isIdentityError,
  isReauthError,
  lastSignInSeconds,
  markDeleteReauth,
  signedInRecently,
  takeDeleteReauth,
  tokenSubject,
} from "../src/lib/reauth";

// Fake unsigned tokens for a made-up member.
const NOW = Date.UTC(2026, 11, 24, 12, 0, 0);
const nowS = NOW / 1000;
const tok = (amr: unknown) =>
  `h.${Buffer.from(JSON.stringify({ sub: "x", amr })).toString("base64url")}.s`;

describe("who has a password", () => {
  const u = (app_metadata: object, identities: { provider: string }[] = []) =>
    ({ app_metadata, identities }) as never;
  test("email/password member", () => expect(hasPassword(u({ providers: ["email"] }))).toBe(true));
  test("Google-only member", () => expect(hasPassword(u({ providers: ["google"] }))).toBe(false));
  test("both", () => expect(hasPassword(u({ providers: ["google", "email"] }))).toBe(true));
  test("older account: identities only", () =>
    expect(hasPassword(u({}, [{ provider: "email" }]))).toBe(true));
  test("signed out", () => expect(hasPassword(null)).toBe(false));
});

describe("recent sign-in (same rule as the server, a minute stricter)", () => {
  test("password 2 minutes ago", () =>
    expect(signedInRecently(tok([{ method: "password", timestamp: nowS - 120 }]), NOW)).toBe(true));
  test("Google 13 minutes ago", () =>
    expect(signedInRecently(tok([{ method: "oauth", timestamp: nowS - 13 * 60 }]), NOW)).toBe(
      true,
    ));
  test("14.5 minutes ago (asks again early)", () =>
    expect(signedInRecently(tok([{ method: "oauth", timestamp: nowS - 870 }]), NOW)).toBe(false));
  test("refreshed 3-day-old session", () => {
    const t = tok([
      { method: "password", timestamp: nowS - 3 * 86400 },
      { method: "token_refresh", timestamp: nowS - 5 },
    ]);
    expect(lastSignInSeconds(t)).toBe(nowS - 3 * 86400);
    expect(signedInRecently(t, NOW)).toBe(false);
  });
  test("no token / no amr / garbage", () => {
    expect(signedInRecently(null, NOW)).toBe(false);
    expect(signedInRecently(tok(undefined), NOW)).toBe(false);
    expect(signedInRecently("not-a-jwt", NOW)).toBe(false);
  });
  test("server refusal is recognised", () => {
    expect(isReauthError("REAUTH_REQUIRED: For your safety…")).toBe(true);
    expect(isReauthError("network down")).toBe(false);
  });
});

describe("the 'confirm with Google' marker", () => {
  beforeEach(() => {
    const m = new Map<string, string>();
    (globalThis as { sessionStorage?: unknown }).sessionStorage = {
      getItem: (k: string) => m.get(k) ?? null,
      setItem: (k: string, v: string) => void m.set(k, v),
      removeItem: (k: string) => void m.delete(k),
    };
  });
  test("same tab, within 15 minutes: returns who asked, once", () => {
    markDeleteReauth("member-a", NOW);
    expect(takeDeleteReauth(NOW + 60_000)).toBe("member-a");
    expect(takeDeleteReauth(NOW + 60_000)).toBeNull();
  });
  test("expired after 15 minutes", () => {
    markDeleteReauth("member-a", NOW);
    expect(takeDeleteReauth(NOW + 16 * 60_000)).toBeNull();
  });
  test("nothing saved (e.g. a shared link to ?confirm=delete)", () => {
    expect(takeDeleteReauth(NOW)).toBeNull();
  });
});

describe("fail closed on sign-in methods", () => {
  for (const m of [
    "otp",
    "magiclink",
    "recovery",
    "invite",
    "email/signup",
    "email_change",
    "token_refresh",
    "anonymous",
    "web3",
    "sso/saml",
    "totp",
    "Password",
    "passkey_v9",
    "",
  ]) {
    test(`"${m}" 1 minute ago doesn't count`, () =>
      expect(signedInRecently(tok([{ method: m, timestamp: nowS - 60 }]), NOW)).toBe(false));
  }
  test("password and Google (oauth) do", () => {
    expect(signedInRecently(tok([{ method: "password", timestamp: nowS - 60 }]), NOW)).toBe(true);
    expect(signedInRecently(tok([{ method: "oauth", timestamp: nowS - 60 }]), NOW)).toBe(true);
  });
  test("app list matches the SQL list exactly", () => {
    const sql = readFileSync(
      `${import.meta.dir}/../drizzle/migrations/0115_delete_reauth.sql`,
      "utf8",
    );
    const m = /a->>'method' IN \(([^)]*)\)/.exec(sql);
    const list = m![1]!.split(",").map((x) => x.trim().replace(/'/g, ""));
    expect([...list].sort()).toEqual([...FRESH_SIGN_IN_METHODS].sort());
  });
});

describe("same account right before deleting", () => {
  const ME = "00000000-0000-4000-8000-00000000000e";
  const OTHER = "00000000-0000-4000-8000-0000000000ff";
  test("token subject is read", () => {
    expect(
      tokenSubject(`h.${Buffer.from(JSON.stringify({ sub: ME })).toString("base64url")}.s`),
    ).toBe(ME);
    expect(tokenSubject(null)).toBe(null);
    expect(tokenSubject("garbage")).toBe(null);
  });
  test("all three match → go ahead", () => expect(identityProblem(ME, ME, ME)).toBe(null));
  test("token for another account → refused", () =>
    expect(isIdentityError(identityProblem(ME, OTHER, ME)!)).toBe(true));
  test("auth server says another account → refused", () =>
    expect(isIdentityError(identityProblem(ME, ME, OTHER)!)).toBe(true));
  test("server check unavailable (null) → refused", () =>
    expect(identityProblem(ME, ME, null)).not.toBe(null));
  test("no token → refused", () => expect(identityProblem(ME, null, ME)).not.toBe(null));
});

test("delete call keeps the client bound (a detached supabase.rpc throws)", () => {
  const legal = readFileSync(`${import.meta.dir}/../src/lib/legal.ts`, "utf8");
  expect(legal).toContain("supabase.rpc.bind(supabase)");
  expect(legal).toContain("p_expected_user: expectedUserId");
  // No new-client fallback to the no-argument function (it lacks the identity check).
  expect(legal).not.toMatch(/rpc\("delete_my_account"\)/);
  expect(legal).toContain('error?.code === "PGRST202") throw { message: DELETE_UNAVAILABLE }');
});
