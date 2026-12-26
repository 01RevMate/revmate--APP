// Late answers about login A must never end login B. Uses the REAL installed
// auth client (GoTrueClient 2.116.0) with a fake auth server and in-memory
// storage shared like localStorage is shared by tabs. No network, no real
// accounts. The first block pins the SDK behaviour that makes its own
// getUser()/signOut() unsafe for this; the rest checks src/lib/authSession
// and src/lib/signOut against the same real client.
import { afterEach, describe, expect, test } from "bun:test";
import { AuthClient } from "@supabase/auth-js";
import { noteAccount, resetFenceForTests } from "@/lib/accountFence";
import {
  forgetLoginIfSame,
  loginFrom,
  readLogin,
  verifyLogin,
  type AuthLike,
} from "@/lib/authSession";
import { checkLoginAfterRejection, signOutEverywhere } from "@/lib/signOut";
import type { CleanupResult } from "@/lib/push";

const URL_ = "https://auth.example.invalid/auth/v1";
const KEY = "sb-test-auth-token";
const nowS = () => Math.floor(Date.now() / 1000);
const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString("base64url");
const user = (id: string) => ({
  id,
  aud: "authenticated",
  role: "authenticated",
  app_metadata: {},
  user_metadata: {},
  created_at: "2026-01-01T00:00:00Z",
});
let serial = 0;
/** A session for member `id` on server session `sid` (new tokens every call). */
const session = (id: string, sid: string, expiresIn = 3600) => {
  serial += 1;
  return {
    access_token: `${b64({ alg: "HS256", typ: "JWT" })}.${b64({ sub: id, session_id: sid, exp: nowS() + expiresIn, n: serial })}.c2ln`,
    refresh_token: `r-${id}-${sid}-${serial}`,
    token_type: "bearer",
    expires_in: expiresIn,
    expires_at: nowS() + expiresIn,
    user: user(id),
  };
};
const json = (status: number, body: object) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

type Faults = { get?: boolean; remove?: boolean; removeNoop?: boolean };
/** Storage shared by "tabs" (clients), with switchable faults. */
function sharedStore() {
  const map = new Map<string, string>();
  const faults: Faults = {};
  return {
    map,
    faults,
    storage: {
      getItem: (k: string) => {
        if (faults.get) throw new Error("storage read failed");
        return map.get(k) ?? null;
      },
      setItem: (k: string, v: string) => void map.set(k, v),
      removeItem: (k: string) => {
        if (faults.remove) throw new Error("storage remove failed");
        if (!faults.removeNoop) map.delete(k);
      },
    },
  };
}
type Pending = { path: string; auth: string | null; resolve: (r: Response) => void };
/** One tab: a real AuthClient whose server replies are held until released. */
function tab(
  store: ReturnType<typeof sharedStore>,
  opts: { hold?: (path: string) => boolean } = {},
) {
  const pending: Pending[] = [];
  const calls: { path: string; auth: string | null }[] = [];
  const replies: Record<string, () => Response> = {};
  const fetchFn = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const u = new URL(String(input));
    const path = u.pathname.replace("/auth/v1", "") + u.search;
    const auth = new Headers(init?.headers).get("Authorization");
    calls.push({ path, auth });
    if (opts.hold?.(path))
      return new Promise<Response>((resolve) => pending.push({ path, auth, resolve }));
    const r = Object.entries(replies).find(([p]) => path.startsWith(p));
    return r ? r[1]() : json(500, { msg: "no route" });
  }) as typeof fetch;
  const events: string[] = [];
  const c = new AuthClient({
    url: URL_,
    storageKey: KEY,
    storage: store.storage,
    fetch: fetchFn,
    autoRefreshToken: false,
    persistSession: true,
    detectSessionInUrl: false,
  });
  c.onAuthStateChange((e, s) => {
    events.push(e);
    noteAccount(s?.user?.id ?? null);
  });
  return { c, auth: c as unknown as AuthLike, pending, calls, replies, events };
}
const stored = (store: ReturnType<typeof sharedStore>) => {
  const raw = store.map.get(KEY);
  return raw ? loginFrom(raw) : null;
};
const tick = () => new Promise((r) => setTimeout(r, 0));
const noPush = async (): Promise<CleanupResult> => ({
  device: "none",
  row: "skipped",
  retry: false,
});

afterEach(() => resetFenceForTests());

describe("pinned: the SDK's own calls end whatever login is stored when they answer", () => {
  test("late getUser() session_not_found for A removes B (signed in meanwhile, other tab)", async () => {
    const store = sharedStore();
    store.map.set(KEY, JSON.stringify(session("A", "sA")));
    const t = tab(store, { hold: (p) => p.startsWith("/user") });
    await t.c.initialize();
    const late = t.c.getUser();
    await tick();
    store.map.set(KEY, JSON.stringify(session("B", "sB"))); // another tab signs B in
    t.pending[0]!.resolve(json(403, { error_code: "session_not_found", msg: "gone" }));
    await late;
    expect(store.map.has(KEY)).toBe(false); // B's login is gone
  });

  test("late signOut() for A removes B (same tab: B signed in on this client)", async () => {
    const store = sharedStore();
    store.map.set(KEY, JSON.stringify(session("A", "sA")));
    const t = tab(store, { hold: (p) => p.startsWith("/logout") });
    t.replies["/token"] = () => json(200, session("B", "sB"));
    await t.c.initialize();
    const late = t.c.signOut();
    await tick();
    await t.c.signInWithPassword({ email: "b@example.invalid", password: "x" });
    expect(stored(store)?.uid).toBe("B");
    t.pending[0]!.resolve(json(204, {}));
    await late;
    expect(store.map.has(KEY)).toBe(false); // B's login is gone
  });

  test("late signOut() error for A also removes B (other tab)", async () => {
    const store = sharedStore();
    store.map.set(KEY, JSON.stringify(session("A", "sA")));
    const t = tab(store, { hold: (p) => p.startsWith("/logout") });
    await t.c.initialize();
    const late = t.c.signOut();
    await tick();
    store.map.set(KEY, JSON.stringify(session("B", "sB")));
    t.pending[0]!.resolve(json(500, { msg: "boom" }));
    expect((await late).error).not.toBeNull();
    expect(store.map.has(KEY)).toBe(false);
  });

  test("the SDK keeps no login in memory: it reads storage on each call", async () => {
    const store = sharedStore();
    store.map.set(KEY, JSON.stringify(session("A", "sA")));
    const t = tab(store);
    await t.c.initialize();
    store.map.set(KEY, JSON.stringify(session("B", "sB")));
    expect((await t.c.getSession()).data.session?.user.id).toBe("B");
  });
});

describe("authSession: identity-bound checks never touch storage", () => {
  test("verifyLogin uses A's own token; a 401/403 answer leaves storage alone", async () => {
    const store = sharedStore();
    store.map.set(KEY, JSON.stringify(session("A", "sA")));
    const t = tab(store);
    t.replies["/user"] = () => json(403, { error_code: "session_not_found" });
    await t.c.initialize();
    const a = (await readLogin(t.auth)) as {
      ok: true;
      login: NonNullable<ReturnType<typeof loginFrom>>;
    };
    expect(await verifyLogin(a.login, t.auth)).toBe("ended");
    expect(stored(store)?.uid).toBe("A");
    expect(t.calls.at(-1)?.auth).toBe(`Bearer ${a.login.access}`);
  });

  test("verifyLogin: network error, 500 and slow answers are 'unknown'", async () => {
    const store = sharedStore();
    store.map.set(KEY, JSON.stringify(session("A", "sA")));
    const t = tab(store, { hold: (p) => p.startsWith("/user") });
    const a = loginFrom(store.map.get(KEY)!)!;
    expect(await verifyLogin(a, t.auth, 50)).toBe("unknown");
    const t2 = tab(store);
    t2.replies["/user"] = () => json(500, {});
    expect(await verifyLogin(a, t2.auth)).toBe("unknown");
    const t3 = tab(store);
    (t3.auth as { fetch: typeof fetch }).fetch = (async () => {
      throw new TypeError("Failed to fetch");
    }) as unknown as typeof fetch;
    expect(await verifyLogin(a, t3.auth)).toBe("unknown");
  });

  test("forgetLoginIfSame: removes A (also after a token refresh), never B or A's fresh login", async () => {
    const store = sharedStore();
    const t = tab(store);
    const a = loginFrom(session("A", "sA"))!;
    store.map.set(KEY, JSON.stringify(session("B", "sB")));
    expect(await forgetLoginIfSame(a, t.auth)).toBe("other");
    expect(stored(store)?.uid).toBe("B");
    store.map.set(KEY, JSON.stringify(session("A", "sA2"))); // A signed in afresh
    expect(await forgetLoginIfSame(a, t.auth)).toBe("other");
    expect(stored(store)?.uid).toBe("A");
    store.map.set(KEY, JSON.stringify(session("A", "sA"))); // A's tokens rotated, same session
    expect(await forgetLoginIfSame(a, t.auth)).toBe("gone");
    expect(store.map.has(KEY)).toBe(false);
  });

  test("forgetLoginIfSame: storage errors or a remove that doesn't stick are 'blocked'", async () => {
    for (const f of [{ remove: true }, { removeNoop: true }, { get: true }] as Faults[]) {
      const store = sharedStore();
      const s = session("A", "sA");
      store.map.set(KEY, JSON.stringify(s));
      const t = tab(store);
      await t.c.initialize();
      await tick();
      Object.assign(store.faults, f);
      expect(await forgetLoginIfSame(loginFrom(s)!, t.auth)).toBe("blocked");
      expect(store.map.has(KEY)).toBe(true);
    }
  });
});

describe("signOutEverywhere with the real client", () => {
  async function signedInA(hold?: (p: string) => boolean) {
    const store = sharedStore();
    store.map.set(KEY, JSON.stringify(session("A", "sA")));
    const t = tab(store, { hold });
    t.replies["/logout"] = () => new Response(null, { status: 204 });
    t.replies["/token"] = () => json(200, session("B", "sB"));
    await t.c.initialize();
    noteAccount("A");
    return { store, t };
  }

  test("normal: A's session ended with its own token (scope local), storage gone, SIGNED_OUT announced", async () => {
    const { store, t } = await signedInA();
    const a = stored(store)!;
    const r = await signOutEverywhere(null, { userId: "A" }, { auth: t.auth, stopPush: noPush });
    expect(r).toMatchObject({ state: "signed-out", serverConfirmed: true });
    expect(store.map.has(KEY)).toBe(false);
    expect(t.events).toContain("SIGNED_OUT");
    const logout = t.calls.find((c) => c.path.startsWith("/logout"))!;
    expect(logout.path).toBe("/logout?scope=local");
    expect(logout.auth).toBe(`Bearer ${a.access}`);
  });

  test("server 500 or network error: still signed out here, says the server wasn't confirmed", async () => {
    const { store, t } = await signedInA();
    t.replies["/logout"] = () => json(500, {});
    const r = await signOutEverywhere(null, { userId: "A" }, { auth: t.auth, stopPush: noPush });
    expect(r).toMatchObject({ state: "signed-out", serverConfirmed: false });
    expect(store.map.has(KEY)).toBe(false);
  });

  test("hung server: signed out here after the limit, no reload needed", async () => {
    const { store, t } = await signedInA((p) => p.startsWith("/logout"));
    const r = await signOutEverywhere(
      null,
      { userId: "A" },
      { auth: t.auth, stopPush: noPush, timeoutMs: 50 },
    );
    expect(r).toMatchObject({ state: "signed-out", serverConfirmed: false });
    expect(store.map.has(KEY)).toBe(false);
    // The late answer arriving afterwards changes nothing.
    store.map.set(KEY, JSON.stringify(session("B", "sB")));
    t.pending[0]!.resolve(new Response(null, { status: 204 }));
    await tick();
    expect(stored(store)?.uid).toBe("B");
  });

  test("B signs in (same tab) while A's server call is slow: B untouched, nothing said or routed", async () => {
    const { store, t } = await signedInA((p) => p.startsWith("/logout"));
    const run = signOutEverywhere(null, { userId: "A" }, { auth: t.auth, stopPush: noPush });
    await tick();
    await tick();
    await t.c.signInWithPassword({ email: "b@example.invalid", password: "x" });
    const before = t.events.length;
    t.pending[0]!.resolve(new Response(null, { status: 204 }));
    expect((await run).state).toBe("skipped");
    expect(stored(store)?.uid).toBe("B");
    expect(t.events.slice(before)).not.toContain("SIGNED_OUT");
  });

  test("B signs in from another tab while A's server call is slow: B untouched", async () => {
    const { store, t } = await signedInA((p) => p.startsWith("/logout"));
    const run = signOutEverywhere(null, { userId: "A" }, { auth: t.auth, stopPush: noPush });
    await tick();
    await tick();
    store.map.set(KEY, JSON.stringify(session("B", "sB")));
    t.pending[0]!.resolve(json(500, {}));
    expect((await run).state).toBe("skipped");
    expect(stored(store)?.uid).toBe("B");
    expect(t.events).not.toContain("SIGNED_OUT");
  });

  test("A signs in afresh in another tab meanwhile: the new login is kept", async () => {
    const { store, t } = await signedInA((p) => p.startsWith("/logout"));
    const run = signOutEverywhere(null, { userId: "A" }, { auth: t.auth, stopPush: noPush });
    await tick();
    await tick();
    store.map.set(KEY, JSON.stringify(session("A", "sA-new")));
    t.pending[0]!.resolve(new Response(null, { status: 204 }));
    expect((await run).state).toBe("skipped");
    expect(loginFrom(store.map.get(KEY)!)?.sid).toBe("sA-new");
  });

  test("A's tokens refresh meanwhile (same session): still signed out", async () => {
    const { store, t } = await signedInA((p) => p.startsWith("/logout"));
    const run = signOutEverywhere(null, { userId: "A" }, { auth: t.auth, stopPush: noPush });
    await tick();
    await tick();
    store.map.set(KEY, JSON.stringify(session("A", "sA")));
    t.pending[0]!.resolve(new Response(null, { status: 204 }));
    expect((await run).state).toBe("signed-out");
    expect(store.map.has(KEY)).toBe(false);
  });

  test("storage won't remove the login: 'blocked', still signed in, no SIGNED_OUT", async () => {
    for (const f of [{ remove: true }, { removeNoop: true }] as Faults[]) {
      const { store, t } = await signedInA();
      Object.assign(store.faults, f);
      const r = await signOutEverywhere(null, { userId: "A" }, { auth: t.auth, stopPush: noPush });
      expect(r.state).toBe("blocked");
      expect(store.map.has(KEY)).toBe(true);
      expect(t.events).not.toContain("SIGNED_OUT");
      resetFenceForTests();
    }
  });

  test("storage can't be read: 'blocked' before anything is done", async () => {
    const { store, t } = await signedInA();
    store.faults.get = true;
    let pushed = false;
    const r = await signOutEverywhere(
      null,
      { userId: "A" },
      {
        auth: t.auth,
        stopPush: async () => ((pushed = true), { device: "none", row: "skipped", retry: false }),
      },
    );
    expect(r.state).toBe("blocked");
    expect(pushed).toBe(false);
  });
});

describe("checkLoginAfterRejection with the real client", () => {
  const out =
    (stopPush = noPush): typeof signOutEverywhere =>
    (qc, o, d) =>
      signOutEverywhere(qc, o, { ...d, stopPush });

  test("server says A's session ended: A signed out, 'expired'", async () => {
    const store = sharedStore();
    store.map.set(KEY, JSON.stringify(session("A", "sA")));
    const t = tab(store);
    t.replies["/user"] = () => json(403, { error_code: "session_not_found" });
    t.replies["/logout"] = () => json(403, {});
    noteAccount("A");
    expect(await checkLoginAfterRejection(null, "A", { auth: t.auth, signOut: out() })).toBe(
      "expired",
    );
    expect(store.map.has(KEY)).toBe(false);
  });

  test("valid / offline / 500 never sign out", async () => {
    for (const reply of [() => json(200, user("A")), () => json(500, {})]) {
      const store = sharedStore();
      store.map.set(KEY, JSON.stringify(session("A", "sA")));
      const t = tab(store);
      t.replies["/user"] = reply;
      noteAccount("A");
      const r = await checkLoginAfterRejection(null, "A", { auth: t.auth, signOut: out() });
      expect(["valid", "unknown"]).toContain(r);
      expect(stored(store)?.uid).toBe("A");
      resetFenceForTests();
    }
  });

  for (const [name, next] of [
    ["B (other tab)", () => session("B", "sB")],
    ["A afresh (other tab)", () => session("A", "sA-new")],
  ] as const) {
    test(`late 'ended' for A after ${name} signed in: nothing removed, 'stale'`, async () => {
      const store = sharedStore();
      store.map.set(KEY, JSON.stringify(session("A", "sA")));
      const t = tab(store, { hold: (p) => p.startsWith("/user") });
      noteAccount("A");
      const run = checkLoginAfterRejection(null, "A", { auth: t.auth, signOut: out() });
      await tick();
      const nextLogin = next();
      store.map.set(KEY, JSON.stringify(nextLogin));
      t.pending[0]!.resolve(json(403, { error_code: "session_not_found" }));
      expect(await run).toBe("stale");
      expect(store.map.get(KEY)).toBe(JSON.stringify(nextLogin));
      expect(t.calls.some((c) => c.path.startsWith("/logout"))).toBe(false);
    });
  }

  test("late 'ended' for A after B signed in on this same tab: 'stale', B kept", async () => {
    const store = sharedStore();
    store.map.set(KEY, JSON.stringify(session("A", "sA")));
    const t = tab(store, { hold: (p) => p.startsWith("/user") });
    t.replies["/token"] = () => json(200, session("B", "sB"));
    await t.c.initialize();
    noteAccount("A");
    const run = checkLoginAfterRejection(null, "A", { auth: t.auth, signOut: out() });
    await tick();
    await t.c.signInWithPassword({ email: "b@example.invalid", password: "x" });
    t.pending[0]!.resolve(json(403, { error_code: "session_not_found" }));
    expect(await run).toBe("stale");
    expect(stored(store)?.uid).toBe("B");
  });

  test("A's tokens rotate during the check: same session, so 'ended' still signs A out", async () => {
    const store = sharedStore();
    store.map.set(KEY, JSON.stringify(session("A", "sA")));
    const t = tab(store, { hold: (p) => p.startsWith("/user") });
    t.replies["/logout"] = () => json(403, {});
    noteAccount("A");
    const run = checkLoginAfterRejection(null, "A", { auth: t.auth, signOut: out() });
    await tick();
    store.map.set(KEY, JSON.stringify(session("A", "sA")));
    t.pending[0]!.resolve(json(403, { error_code: "session_not_found" }));
    expect(await run).toBe("expired");
    expect(store.map.has(KEY)).toBe(false);
  });

  test("storage stuck while signing out: 'unknown', not 'expired'", async () => {
    const store = sharedStore();
    store.map.set(KEY, JSON.stringify(session("A", "sA")));
    const t = tab(store);
    t.replies["/user"] = () => json(401, {});
    t.replies["/logout"] = () => json(401, {});
    noteAccount("A");
    store.faults.removeNoop = true;
    expect(await checkLoginAfterRejection(null, "A", { auth: t.auth, signOut: out() })).toBe(
      "unknown",
    );
    expect(store.map.has(KEY)).toBe(true);
  });
});
