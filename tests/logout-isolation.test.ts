// Shared-device sign-out: the next person never sees or receives anything of
// the last member's; a late answer for A never acts for B; an ended login
// signs out properly, other errors don't. Fake members only, no network.
import { beforeEach, describe, expect, test } from "bun:test";
import { readFileSync } from "fs";
import { execSync } from "child_process";
import {
  AuthApiError,
  AuthRetryableFetchError,
  AuthSessionMissingError,
} from "@supabase/supabase-js";

const mem = (init: Record<string, string> = {}) => {
  const m = new Map(Object.entries(init));
  return {
    m,
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k),
  };
};
// push.ts keeps its retry note in localStorage.
const ls = mem();
(globalThis as { localStorage?: unknown }).localStorage = ls;

const fence = await import("../src/lib/accountFence");
const push = await import("../src/lib/push");
const so = await import("../src/lib/signOut");
const { PERSONAL_KEYS, OWNER_KEY, forgetDeparting, settleOnStart, noteAccount, fenceFor } = fence;

const src = (p: string) => readFileSync(`${import.meta.dir}/../${p}`, "utf8");
const A = "00000000-0000-4000-8000-0000000000a1";
const B = "00000000-0000-4000-8000-0000000000b2";
const tick = (ms = 0) => new Promise((r) => setTimeout(r, ms));
const never = <T>() => new Promise<T>(() => {});

beforeEach(() => {
  fence.resetFenceForTests();
  ls.m.clear();
});

describe("account fence", () => {
  test("a fence made for A dies the moment the account changes, and stays dead", () => {
    noteAccount(A);
    const f = fenceFor(A);
    expect(f.alive()).toBe(true);
    noteAccount(null);
    expect(f.alive()).toBe(false);
    noteAccount(A); // A again later is a new sign-in, not the old one
    expect(f.alive()).toBe(false);
  });

  test("token refreshes for the same member don't move it", () => {
    noteAccount(A);
    const f = fenceFor(A);
    noteAccount(A);
    expect(f.alive()).toBe(true);
  });

  test("listeners run synchronously, in the same call as the change", () => {
    noteAccount(A);
    const seen: string[] = [];
    fence.onAccountChange(({ from, to }) => seen.push(`${from}->${to}`));
    noteAccount(B);
    expect(seen).toEqual([`${A}->${B}`]);
  });
});

describe("departing member's device storage", () => {
  const filled = (owner?: string) =>
    mem({
      ...Object.fromEntries(PERSONAL_KEYS.map((k) => [k, "x"])),
      [`revmate:business-draft:${A}`]: "{}",
      "revmate:theme": "dark",
      [`revmate:consent:${A}:ai-diagnose`]: "1",
      ...(owner ? { [OWNER_KEY]: owner } : {}),
    });

  test("guest → A keeps the guest's draft and records A as owner", () => {
    const s = filled();
    forgetDeparting(null, A, s);
    expect(s.m.get("revmate-pending-advert")).toBe("x");
    expect(s.m.get(OWNER_KEY)).toBe(A);
  });

  test("A → guest removes A's things; theme and per-account consent stay", () => {
    const s = filled(A);
    forgetDeparting(A, null, s);
    expect(Object.fromEntries(s.m)).toEqual({
      "revmate:theme": "dark",
      [`revmate:consent:${A}:ai-diagnose`]: "1",
    });
  });

  test("A → B removes A's things and makes B the owner", () => {
    const s = filled(A);
    forgetDeparting(A, B, s);
    expect(s.m.has("revmate:basket")).toBe(false);
    expect(s.m.get(OWNER_KEY)).toBe(B);
  });

  test("late 'A left' in another tab after B already owns the storage removes nothing of B's", () => {
    const s = filled(B); // B signed in in tab 1 and has fresh things
    forgetDeparting(A, null, s); // tab 2 hears about A late
    expect(s.m.get("revmate:basket")).toBe("x");
    expect(s.m.get(OWNER_KEY)).toBe(B);
    expect(s.m.has(`revmate:business-draft:${A}`)).toBe(false); // A's own key still goes
  });

  test("fresh start after A's login ended while closed removes A's things", () => {
    const s = filled(A);
    settleOnStart(null, s);
    expect(s.m.has("revmate-pending-advert")).toBe(false);
    expect(s.m.has(OWNER_KEY)).toBe(false);
  });

  test("fresh start as the same member keeps everything", () => {
    const s = filled(A);
    settleOnStart(A, s);
    expect(s.m.get("revmate-pending-advert")).toBe("x");
  });
});

describe("push cleanup on this device", () => {
  type Sub = { endpoint: string; unsubscribe: () => Promise<boolean> };
  const E1 = "https://push.example.invalid/e1";
  const E2 = "https://push.example.invalid/e2";
  function fakeDevice(opts: { owner?: string; endpoint?: string } = {}) {
    const st = {
      sub: { endpoint: opts.endpoint ?? E1 } as { endpoint: string } | null,
      rows: new Map<string, string>(opts.owner ? [[opts.endpoint ?? E1, opts.owner]] : []),
      deletes: [] as string[],
      unsubs: 0,
      lookup: () => Promise.resolve(st.sub ? mk(st.sub.endpoint) : null),
      unsub: (): Promise<boolean> => Promise.resolve(true),
      del: (): Promise<void> => Promise.resolve(),
      owned: (u: string, e: string) => Promise.resolve(st.rows.get(e) === u),
    };
    const mk = (endpoint: string): Sub => ({
      endpoint,
      unsubscribe: async () => {
        const r = await st.unsub();
        if (r === true) {
          st.unsubs++;
          if (st.sub?.endpoint === endpoint) st.sub = null;
        }
        return r;
      },
    });
    push.device.current = () => st.lookup();
    push.device.ownedBy = (u, e) => st.owned(u, e);
    push.device.deleteRow = async (u, e) => {
      await st.del();
      st.deletes.push(`${u}|${e}`);
      if (st.rows.get(e) === u) st.rows.delete(e);
    };
    return st;
  }
  beforeEach(() => push.setPushStepTimeoutForTests(60));

  test("deletes only the leaver's row (by user id) and unsubscribes", async () => {
    const d = fakeDevice({ owner: A });
    const r = await push.stopPushFor(A);
    expect(r).toEqual({ device: "stopped", row: "deleted" });
    expect(d.deletes).toEqual([`${A}|${E1}`]);
    expect(push.pendingPushCleanup()).toBeNull();
  });

  test("row delete error is honoured (reported), browser still unsubscribed", async () => {
    const d = fakeDevice({ owner: A });
    d.del = () => Promise.reject(new Error("permission denied"));
    expect(await push.stopPushFor(A)).toEqual({ device: "stopped", row: "failed" });
  });

  test("hung lookup: bounded, nothing changed, retry kept for A with unknown endpoint", async () => {
    const d = fakeDevice({ owner: A });
    d.lookup = () => never();
    const t0 = Date.now();
    expect((await push.stopPushFor(A)).device).toBe("pending");
    expect(Date.now() - t0).toBeLessThan(1000);
    expect(push.pendingPushCleanup()).toEqual({ owner: A, endpoint: null });
  });

  test("browser says false / hangs / throws: pending, retry bound to A + endpoint", async () => {
    for (const how of ["false", "hang", "throw"] as const) {
      ls.m.clear();
      const d = fakeDevice({ owner: A });
      d.unsub = () =>
        how === "false"
          ? Promise.resolve(false)
          : how === "hang"
            ? never()
            : Promise.reject(new Error("x"));
      expect((await push.stopPushFor(A)).device).toBe("pending");
      expect(push.pendingPushCleanup()).toEqual({ owner: A, endpoint: E1 });
    }
    await tick(10);
  });

  test("retry never touches a different subscription (B's new one) and clears itself", async () => {
    ls.setItem(push.CLEANUP_KEY, JSON.stringify({ owner: A, endpoint: E1 }));
    const d = fakeDevice({ owner: B, endpoint: E2 });
    expect(await push.retryPushCleanup(B)).toBe("done");
    expect(d.unsubs).toBe(0);
    expect(d.deletes).toEqual([]);
    expect(push.pendingPushCleanup()).toBeNull();
  });

  test("retry with unknown endpoint never removes the signed-in member's own subscription", async () => {
    ls.setItem(push.CLEANUP_KEY, JSON.stringify({ owner: A, endpoint: null }));
    const d = fakeDevice({ owner: B, endpoint: E2 });
    expect(await push.retryPushCleanup(B)).toBe("done");
    expect(d.unsubs).toBe(0);
  });

  test("retry: owner check fails → keeps the retry and touches nothing", async () => {
    ls.setItem(push.CLEANUP_KEY, JSON.stringify({ owner: A, endpoint: E1 }));
    const d = fakeDevice({ owner: A });
    d.owned = () => Promise.reject(new Error("offline"));
    expect(await push.retryPushCleanup(B)).toBe("kept");
    expect(d.unsubs).toBe(0);
  });

  test("retry finishes A's own leftover subscription (guest or A back)", async () => {
    for (const who of [null, A]) {
      ls.setItem(push.CLEANUP_KEY, JSON.stringify({ owner: A, endpoint: E1 }));
      const d = fakeDevice({ owner: A });
      expect(await push.retryPushCleanup(who)).toBe("done");
      expect(d.unsubs).toBe(1);
    }
  });

  test("late A unsubscribe can't remove B's subscription: it re-checks the endpoint first", async () => {
    const d = fakeDevice({ owner: A });
    let releaseDelete!: () => void;
    d.del = () => new Promise<void>((r) => (releaseDelete = r));
    push.setPushStepTimeoutForTests(5000);
    const leaving = push.stopPushFor(A);
    await tick(10);
    // Meanwhile the subscription on this device changes to B's.
    d.sub = { endpoint: E2 };
    d.rows.set(E2, B);
    releaseDelete();
    expect(await leaving).toEqual({ device: "stopped", row: "deleted" });
    expect(d.sub).toEqual({ endpoint: E2 });
    expect(d.unsubs).toBe(0);
  });

  test("steps run one at a time: B's status check waits for A's cleanup", async () => {
    const d = fakeDevice({ owner: A });
    const order: string[] = [];
    d.del = async () => {
      order.push("A delete start");
      await tick(30);
      order.push("A delete end");
    };
    const leaving = push.stopPushFor(A);
    const status = push.serial(async () => void order.push("B status"));
    await Promise.all([leaving, status]);
    expect(order).toEqual(["A delete start", "A delete end", "B status"]);
  });

  test("a timed-out unsubscribe is counted until it really finishes; a hung lookup isn't", async () => {
    const before = push.outstandingPushSteps();
    await expect(push.bounded("lookup", never())).rejects.toBeInstanceOf(push.PushStepTimeout);
    expect(push.outstandingPushSteps()).toBe(before);
    let release!: (v: boolean) => void;
    const slow = new Promise<boolean>((r) => (release = r));
    await expect(push.bounded("unsubscribe", slow, true)).rejects.toBeInstanceOf(
      push.PushStepTimeout,
    );
    expect(push.outstandingPushSteps()).toBe(before + 1);
    release(true);
    await tick();
    expect(push.outstandingPushSteps()).toBe(before);
  });
});

describe("signing out", () => {
  test("stops push for A while A is signed in, then ends the login", async () => {
    noteAccount(A);
    const order: string[] = [];
    const r = await so.signOutEverywhere(
      null,
      { userId: A },
      {
        stopPush: async (u) => (order.push(`push ${u}`), { device: "stopped", row: "deleted" }),
        serverSignOut: async () => (order.push("server"), { error: null }),
      },
    );
    expect(order).toEqual([`push ${A}`, "server"]);
    expect(r).toEqual({ serverConfirmed: true, push: "stopped" });
  });

  test("B signed in while A's push cleanup was running: A's sign-out stops, B stays", async () => {
    noteAccount(A);
    let serverCalls = 0;
    const r = await so.signOutEverywhere(
      null,
      { userId: A },
      {
        stopPush: async () => {
          noteAccount(B);
          return { device: "stopped", row: "deleted" };
        },
        serverSignOut: async () => (serverCalls++, { error: null }),
      },
    );
    expect(r.skipped).toBe(true);
    expect(serverCalls).toBe(0);
  });

  test("asking to sign out A while B is signed in does nothing", async () => {
    noteAccount(B);
    let calls = 0;
    const r = await so.signOutEverywhere(
      null,
      { userId: A },
      {
        stopPush: async () => (calls++, { device: "stopped", row: "deleted" }),
        serverSignOut: async () => (calls++, { error: null }),
      },
    );
    expect([r.skipped, calls]).toEqual([true, 0]);
  });

  test("server never answers: login removed here, reload, note saved; only if still A", async () => {
    noteAccount(A);
    let reloads = 0;
    const r = await so.signOutEverywhere(
      null,
      { userId: A },
      {
        stopPush: async () => ({ device: "pending", row: "failed" }),
        serverSignOut: () => never(),
        hardReload: () => void reloads++,
        timeoutMs: 30,
      },
    );
    expect([r.serverConfirmed, r.push, reloads]).toEqual([false, "pending", 1]);
    // …but not when B signed in meanwhile.
    fence.resetFenceForTests();
    noteAccount(A);
    let reloads2 = 0;
    await so.signOutEverywhere(
      null,
      { userId: A },
      {
        stopPush: async () => ({ device: "stopped", row: "deleted" }),
        serverSignOut: () => (noteAccount(B), never()),
        hardReload: () => void reloads2++,
        timeoutMs: 30,
      },
    );
    expect(reloads2).toBe(0);
  });

  test("messages are honest about what wasn't confirmed", () => {
    expect(so.signOutMessage({ serverConfirmed: true, push: "stopped" })).toBeNull();
    expect(so.signOutMessage({ serverConfirmed: true, push: "pending" })).toContain(
      "may still show your notifications",
    );
    expect(so.signOutMessage({ serverConfirmed: false, push: "none" })).toContain("on this device");
  });

  test("the saved login is removed by key", () => {
    const s = mem({
      "sb-x-auth-token": "t",
      "sb-x-auth-token-code-verifier": "v",
      "revmate:theme": "dark",
    });
    so.forgetSavedLogin("sb-x-auth-token", s);
    expect(Object.fromEntries(s.m)).toEqual({ "revmate:theme": "dark" });
  });
});

describe("is the login really over? (after a 401)", () => {
  test("only the auth server rejecting the login counts", () => {
    expect(
      so.loginEnded(new AuthApiError("Invalid Refresh Token", 400, "refresh_token_not_found")),
    ).toBe(true);
    expect(so.loginEnded(new AuthApiError("bad jwt", 403, "bad_jwt"))).toBe(true);
    expect(so.loginEnded(new AuthSessionMissingError())).toBe(true);
    expect(so.loginEnded(new AuthRetryableFetchError("Failed to fetch", 0))).toBe(false);
    expect(so.loginEnded(new AuthApiError("server error", 500, undefined))).toBe(false);
    expect(so.loginEnded(new Error("offline"))).toBe(false);
  });

  const ok = (id: string) => async () => ({ data: { user: { id } }, error: null });
  const err = (e: unknown) => async () => ({ data: { user: null }, error: e });
  const countSignOut = () => {
    const c = {
      n: 0,
      fn: (async () => (
        c.n++,
        { serverConfirmed: true, push: "none" }
      )) as unknown as typeof so.signOutEverywhere,
    };
    return c;
  };

  test("valid → stays; ended → signs A out; offline/5xx/slow → stays", async () => {
    noteAccount(A);
    const c = countSignOut();
    expect(await so.checkLoginAfterRejection(null, A, { getUser: ok(A), signOut: c.fn })).toBe(
      "valid",
    );
    expect(
      await so.checkLoginAfterRejection(null, A, {
        getUser: err(new AuthRetryableFetchError("x", 0)),
        signOut: c.fn,
      }),
    ).toBe("unknown");
    expect(
      await so.checkLoginAfterRejection(null, A, {
        getUser: err(new AuthApiError("x", 500, undefined)),
        signOut: c.fn,
      }),
    ).toBe("unknown");
    expect(
      await so.checkLoginAfterRejection(null, A, {
        getUser: () => never(),
        signOut: c.fn,
        timeoutMs: 30,
      }),
    ).toBe("unknown");
    expect(c.n).toBe(0);
    expect(
      await so.checkLoginAfterRejection(null, A, {
        getUser: err(new AuthApiError("bad jwt", 403, "bad_jwt")),
        signOut: c.fn,
      }),
    ).toBe("expired");
    expect(c.n).toBe(1);
  });

  test("late answer for A after B signed in: does nothing (stale)", async () => {
    noteAccount(A);
    const c = countSignOut();
    let answer!: (v: Awaited<ReturnType<ReturnType<typeof err>>>) => void;
    const pending = so.checkLoginAfterRejection(null, A, {
      getUser: () => new Promise((r) => (answer = r)),
      signOut: c.fn,
    });
    await tick();
    noteAccount(null);
    noteAccount(B);
    answer({ data: { user: null }, error: new AuthApiError("bad jwt", 403, "bad_jwt") });
    expect(await pending).toBe("stale");
    expect(c.n).toBe(0);
  });

  test("the SDK ending A's login itself ('session not found') reports expired, no second sign-out", async () => {
    noteAccount(A);
    const c = countSignOut();
    const r = await so.checkLoginAfterRejection(null, A, {
      getUser: async () => (
        noteAccount(null),
        { data: { user: null }, error: new AuthSessionMissingError() }
      ),
      signOut: c.fn,
    });
    expect([r, c.n]).toEqual(["expired", 0]);
  });

  test("answer says someone else is signed in: stale", async () => {
    noteAccount(A);
    expect(await so.checkLoginAfterRejection(null, A, { getUser: ok(B) })).toBe("stale");
  });
});

describe("wiring", () => {
  test("no direct supabase.auth.signOut() outside signOut.ts", () => {
    const hits = execSync(`grep -rln "auth.signOut(" src || true`, { cwd: `${import.meta.dir}/..` })
      .toString()
      .trim()
      .split("\n")
      .filter(Boolean);
    expect(hits).toEqual(["src/lib/signOut.ts"]);
  });

  test("the fence registers before anything else, and root clears the cache in the same tick", () => {
    expect(src("src/lib/accountFence.ts")).toContain(
      "supabase.auth.onAuthStateChange((_event, session) => noteAccount(",
    );
    const r = src("src/routes/__root.tsx");
    expect(r).toMatch(
      /onAccountChange\(\(\{ to \}\) => \{\s*void queryClient\.cancelQueries\(\);\s*queryClient\.getMutationCache\(\)\.clear\(\);\s*queryClient\.clear\(\);/,
    );
  });

  test("Fix a problem gates the 401 outcome on its own check token and the account", () => {
    const d = src("src/routes/diagnose.tsx");
    expect(d).toMatch(
      /const check = \+\+loginCheckRef\.current;\s*const login = await checkLoginAfterRejection\(queryClient, uid\);[\s\S]{0,250}if \(check !== loginCheckRef\.current \|\| login === "stale"\) return;/,
    );
    // Cancelled by user actions and unmount, not by clearing private fields.
    expect(d.match(/loginCheckRef\.current \+= 1;/g)?.length).toBe(2);
    expect(d).toContain("loginCheckRef.current = check;");
  });

  test("push row deletes are owner-scoped everywhere", () => {
    const p = src("src/lib/push.ts");
    expect(p).toMatch(/\.delete\(\)\s*\.eq\("endpoint", endpoint\)\s*\.eq\("user_id", userId\)/);
    expect(p.match(/\.delete\(\)/g)?.length).toBe(1);
  });
});
