import { beforeEach, describe, expect, test } from "bun:test";
import {
  hasPassword,
  isReauthError,
  lastSignInSeconds,
  markDeleteReauth,
  signedInRecently,
  takeDeleteReauth,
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
