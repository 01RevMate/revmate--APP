import { describe, expect, test } from "bun:test";
import { readFileSync } from "fs";
import {
  decideAuthLink,
  GOOGLE_STATE_KEY,
  REFUSED_KEY,
  runAuthLinkGuard,
  type GuardInput,
} from "../src/lib/authLinkGuard";
import { AUTH_LINK_GUARD_SCRIPT } from "../src/lib/authLinkGuard.boot";
// @ts-expect-error plain JS build helper
import { bootModule, buildBoot } from "../scripts/build-auth-guard.mjs";

// Fake, unsigned tokens for a made-up user. No real account or service.
const NOW = Date.UTC(2026, 11, 24, 12, 0, 0);
const nowS = NOW / 1000;
const ME = "00000000-0000-4000-8000-00000000aaaa";
const OTHER = "00000000-0000-4000-8000-00000000bbbb";
const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString("base64url");
const jwt = (claims: object) => `${b64({ alg: "HS256" })}.${b64(claims)}.sig`;
const token = (method: string, ageS = 5, sub = ME) =>
  jwt({ sub, exp: nowS + 3600, amr: [{ method, timestamp: nowS - ageS }] });
const frag = (access: string, extra = "") =>
  `#access_token=${access}&refresh_token=r1&expires_in=3600&token_type=bearer${extra}`;
const CODE = "0123456789abcdef0123456789abcdef";
const input = (over: Partial<GuardInput>): GuardInput => ({
  path: "/",
  search: "",
  hash: "",
  now: NOW,
  googleState: null,
  currentUserId: null,
  ...over,
});

describe("Google return", () => {
  const back = { search: `?rm_g=${CODE}`, hash: frag(token("oauth")) };
  test("matching, unexpired code from this tab → allowed", () => {
    expect(decideAuthLink(input({ ...back, googleState: { v: CODE, exp: NOW + 1000 } }))).toEqual({
      action: "allow",
      kind: "google",
    });
  });
  test("also allowed when already signed in (member chose to sign in)", () => {
    const d = decideAuthLink(
      input({ ...back, googleState: { v: CODE, exp: NOW + 1 }, currentUserId: OTHER }),
    );
    expect(d.action).toBe("allow");
  });
  test("fresh tab (no saved code) → refused", () => {
    expect(decideAuthLink(input(back))).toEqual({ action: "strip", reason: "state-missing" });
  });
  test("different code → refused", () => {
    const d = decideAuthLink(
      input({ ...back, googleState: { v: CODE.replace("0", "f"), exp: NOW + 1000 } }),
    );
    expect(d).toEqual({ action: "strip", reason: "state-mismatch" });
  });
  test("expired code → refused", () => {
    const d = decideAuthLink(input({ ...back, googleState: { v: CODE, exp: NOW - 1 } }));
    expect(d).toEqual({ action: "strip", reason: "state-expired" });
  });
  test("short/empty code never matches", () => {
    const d = decideAuthLink(
      input({ search: "?rm_g=", hash: back.hash, googleState: { v: "", exp: NOW + 1 } }),
    );
    expect(d.action).toBe("strip");
  });
  test("cancel / error return (no tokens) passes through", () => {
    const d = decideAuthLink(
      input({ search: `?rm_g=${CODE}`, hash: "#error=access_denied&error_description=cancelled" }),
    );
    expect(d).toEqual({ action: "none" });
  });
});

describe("links with tokens but no Google code", () => {
  test("plain token link (login CSRF) → refused", () => {
    expect(decideAuthLink(input({ hash: frag(token("password")) }))).toEqual({
      action: "strip",
      reason: "unverified",
    });
  });
  test("tokens in the query string → refused", () => {
    expect(
      decideAuthLink(input({ search: `?access_token=${token("oauth")}&refresh_token=r` })).action,
    ).toBe("strip");
  });
  test("made-up state parameter changes nothing", () => {
    expect(decideAuthLink(input({ hash: frag(token("oauth"), "&state=x") })).action).toBe("strip");
  });
});

describe("email links (by type and the token's own sign-in method)", () => {
  const cases: [string, string, string, boolean][] = [
    ["signup", "email/signup", "/", true],
    ["signup", "otp", "/garage", true],
    ["recovery", "recovery", "/reset-password", true],
    ["recovery", "recovery", "/", false], // resets only land on the reset page
    ["invite", "invite", "/", true],
    ["magiclink", "magiclink", "/", true],
    ["email_change", "email_change", "/", true],
    ["signup", "password", "/", false], // type claims email, token says password
    ["recovery", "oauth", "/reset-password", false],
    ["signup", "token_refresh", "/", false],
    ["weird", "otp", "/", false],
  ];
  for (const [type, method, path, ok] of cases) {
    test(`type=${type}, token method ${method}, ${path} → ${ok ? "allowed" : "refused"}`, () => {
      const d = decideAuthLink(input({ path, hash: frag(token(method), `&type=${type}`) }));
      expect(d.action).toBe(ok ? "allow" : "strip");
    });
  }
  test("email token older than 10 minutes → refused", () => {
    expect(
      decideAuthLink(input({ hash: frag(token("email/signup", 11 * 60), "&type=signup") })).action,
    ).toBe("strip");
  });
  test("expired token → refused", () => {
    const t = jwt({ sub: ME, exp: nowS - 1, amr: [{ method: "recovery", timestamp: nowS - 5 }] });
    expect(
      decideAuthLink(input({ path: "/reset-password", hash: frag(t, "&type=recovery") })).action,
    ).toBe("strip");
  });
  test("not a token at all → refused", () => {
    expect(decideAuthLink(input({ hash: frag("garbage", "&type=signup") })).action).toBe("strip");
  });
  test("signed in as someone else → refused", () => {
    const d = decideAuthLink(
      input({ hash: frag(token("email/signup", 5, ME), "&type=signup"), currentUserId: OTHER }),
    );
    expect(d).toEqual({ action: "strip", reason: "other-account" });
  });
  test("signed in as the same person → allowed", () => {
    const d = decideAuthLink(
      input({ hash: frag(token("email_change", 5, ME), "&type=email_change"), currentUserId: ME }),
    );
    expect(d.action).toBe("allow");
  });
});

/** A tiny fake browser tab: location, history, sessionStorage, localStorage. */
function fakeTab(
  url: string,
  session: Record<string, string> = {},
  local: Record<string, string> = {},
) {
  const u = new URL(url);
  const store = (m: Record<string, string>) => ({
    getItem: (k: string) => (k in m ? m[k]! : null),
    setItem: (k: string, v: string) => void (m[k] = v),
    removeItem: (k: string) => void delete m[k],
    key: (i: number) => Object.keys(m)[i] ?? null,
    get length() {
      return Object.keys(m).length;
    },
  });
  const win = {
    location: { pathname: u.pathname, search: u.search, hash: u.hash },
    history: {
      state: null,
      replaceState(_s: unknown, _t: string, next: string) {
        const n = new URL(next, u.origin);
        win.location = { pathname: n.pathname, search: n.search, hash: n.hash };
      },
    },
    sessionStorage: store(session),
    localStorage: store(local),
  };
  return {
    win,
    session,
    address: () => win.location.pathname + win.location.search + win.location.hash,
  };
}

// Both the TypeScript function and the generated inline script must behave the same.
const runners: [string, (w: ReturnType<typeof fakeTab>["win"]) => void][] = [
  ["runAuthLinkGuard", (w) => runAuthLinkGuard(w as unknown as Window)],
  [
    "inline <head> script",
    (w) => {
      const realNow = Date.now;
      Date.now = () => NOW;
      try {
        new Function("window", "location", "history", AUTH_LINK_GUARD_SCRIPT)(
          w,
          w.location,
          w.history,
        );
      } finally {
        Date.now = realNow;
      }
    },
  ],
];

for (const [name, run] of runners) {
  describe(`in a tab (${name})`, () => {
    const realNow = Date.now;
    const withNow = (f: () => void) => {
      Date.now = () => NOW;
      try {
        f();
      } finally {
        Date.now = realNow;
      }
    };
    test("attacker link in a fresh tab: tokens removed, nothing left on the address", () => {
      const t = fakeTab(`https://revmate.co.uk/${frag(token("password"))}`);
      withNow(() => run(t.win));
      expect(t.address()).toBe("/");
      expect(t.session[REFUSED_KEY]).toBe("unverified");
    });
    test("legitimate Google return: code removed, tokens kept for Supabase, code single-use", () => {
      const saved = JSON.stringify({ v: CODE, exp: NOW + 60_000 });
      const t = fakeTab(`https://revmate.co.uk/?rm_g=${CODE}${frag(token("oauth"))}`, {
        [GOOGLE_STATE_KEY]: saved,
      });
      withNow(() => run(t.win));
      expect(t.address()).toBe(`/${frag(token("oauth"))}`);
      expect(t.session[GOOGLE_STATE_KEY]).toBeUndefined();
      expect(t.session[REFUSED_KEY]).toBeUndefined();
      // Replaying the same return (back button / copied link) is refused.
      const again = fakeTab(
        `https://revmate.co.uk/?rm_g=${CODE}${frag(token("oauth"))}`,
        t.session,
      );
      withNow(() => run(again.win));
      expect(again.address()).toBe("/");
      expect(again.session[REFUSED_KEY]).toBe("state-missing");
    });
    test("mismatched code: refused and the saved code is used up", () => {
      const saved = JSON.stringify({ v: CODE, exp: NOW + 60_000 });
      const t = fakeTab(`https://revmate.co.uk/?rm_g=${"f".repeat(32)}${frag(token("oauth"))}`, {
        [GOOGLE_STATE_KEY]: saved,
      });
      withNow(() => run(t.win));
      expect(t.address()).toBe("/");
      expect(t.session[GOOGLE_STATE_KEY]).toBeUndefined();
    });
    test("other query parameters survive", () => {
      const t = fakeTab(
        `https://revmate.co.uk/marketplace?type=car&access_token=x&refresh_token=y`,
      );
      withNow(() => run(t.win));
      expect(t.address()).toBe("/marketplace?type=car");
    });
    test("password reset email link is left for Supabase", () => {
      const h = frag(token("recovery"), "&type=recovery");
      const t = fakeTab(`https://revmate.co.uk/reset-password${h}`);
      withNow(() => run(t.win));
      expect(t.address()).toBe(`/reset-password${h}`);
    });
    test("email link while signed in as someone else is refused", () => {
      const t = fakeTab(
        `https://revmate.co.uk/${frag(token("email/signup"), "&type=signup")}`,
        {},
        { "sb-proj-auth-token": JSON.stringify({ user: { id: OTHER } }) },
      );
      withNow(() => run(t.win));
      expect(t.address()).toBe("/");
      expect(t.session[REFUSED_KEY]).toBe("other-account");
    });
    test("ordinary pages are untouched", () => {
      const t = fakeTab(`https://revmate.co.uk/u/someone?tab=garage#posts`);
      withNow(() => run(t.win));
      expect(t.address()).toBe("/u/someone?tab=garage#posts");
    });
  });
}

test("the committed inline script is up to date with authLinkGuard.ts", async () => {
  const fresh = bootModule(await buildBoot());
  expect(readFileSync(`${import.meta.dir}/../src/lib/authLinkGuard.boot.ts`, "utf8")).toBe(fresh);
});
