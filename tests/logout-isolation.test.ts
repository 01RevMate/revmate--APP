// Shared-device sign-out: the next person never sees or receives anything of
// the last member's; a late answer for A never acts for B. Fake members, fake
// device and fake storage only; no network. Late SDK answers against the real
// auth client are in tests/auth-late-results.test.ts.
import { beforeEach, describe, expect, test } from "bun:test";
import { readFileSync } from "fs";
import { execSync } from "child_process";

type Faults = {
  set?: (k: string) => boolean;
  remove?: (k: string) => boolean;
  noop?: (k: string) => boolean;
  get?: (k: string) => boolean;
};
const mem = (init: Record<string, string> = {}) => {
  const m = new Map(Object.entries(init));
  const f: Faults = {};
  return {
    m,
    f,
    getItem: (k: string) => {
      if (f.get?.(k)) throw new Error("read failed");
      return m.get(k) ?? null;
    },
    setItem: (k: string, v: string) => {
      if (f.set?.(k)) throw new Error("quota");
      m.set(k, v);
    },
    removeItem: (k: string) => {
      if (f.remove?.(k)) throw new Error("remove failed");
      if (!f.noop?.(k)) m.delete(k);
    },
  };
};
// push.ts keeps its device notes in localStorage.
const ls = mem();
(globalThis as { localStorage?: unknown }).localStorage = ls;

const fence = await import("../src/lib/accountFence");
const push = await import("../src/lib/push");
const so = await import("../src/lib/signOut");
const session = await import("../src/lib/authSession");
// One holder at a time, like Web Locks across tabs.
function simpleLocks() {
  let chain: Promise<unknown> = Promise.resolve();
  return {
    request: (_n: string, _o: { signal?: AbortSignal }, cb: () => Promise<unknown>) => {
      const run = chain.then(cb, cb);
      chain = run.catch(() => {});
      return run;
    },
  };
}
const {
  PERSONAL_KEYS,
  OWNER_KEY,
  QUARANTINE,
  forgetDeparting,
  settleOnStart,
  noteAccount,
  fenceFor,
  personalGet,
  personalSet,
} = fence;

const src = (p: string) => readFileSync(`${import.meta.dir}/../${p}`, "utf8");
const A = "00000000-0000-4000-8000-0000000000a1";
const B = "00000000-0000-4000-8000-0000000000b2";
const tick = (ms = 0) => new Promise((r) => setTimeout(r, ms));
const never = <T>() => new Promise<T>(() => {});
function deferred<T>() {
  let resolve!: (v: T) => void;
  let reject!: (e: unknown) => void;
  const promise = new Promise<T>((res, rej) => ((resolve = res), (reject = rej)));
  return { promise, resolve, reject };
}

beforeEach(() => {
  fence.resetFenceForTests();
  // By default the saved login agrees with this tab; tests that need a
  // lagging tab or unreadable storage override these.
  fence.persisted.uid = () => fence.currentAccount();
  push.pushIdentity.stored = () => fence.currentAccount();
  session.authLocks.get = simpleLocks;
  ls.m.clear();
  for (const k of Object.keys(ls.f)) delete ls.f[k as keyof Faults];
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

describe("member's device storage: owner-gated, fails closed", () => {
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
    expect(forgetDeparting(null, A, s)).toBe(true);
    expect(s.m.get("revmate-pending-advert")).toBe("x");
    expect(s.m.get(OWNER_KEY)).toBe(A);
  });

  test("A → guest removes A's things; theme and per-account consent stay", () => {
    const s = filled(A);
    expect(forgetDeparting(A, null, s)).toBe(true);
    expect(Object.fromEntries(s.m)).toEqual({
      "revmate:theme": "dark",
      [`revmate:consent:${A}:ai-diagnose`]: "1",
    });
  });

  test("A → B removes A's things (A's draft included) and makes B the owner", () => {
    const s = filled(A);
    expect(forgetDeparting(A, B, s)).toBe(true);
    expect(s.m.has("revmate:basket")).toBe(false);
    expect(s.m.has("revmate-pending-advert")).toBe(false);
    expect(s.m.get(OWNER_KEY)).toBe(B);
  });

  test("late 'A left' in another tab after B already owns the storage removes nothing of B's", () => {
    const s = filled(B);
    forgetDeparting(A, null, s);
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

  for (const [name, fault] of [
    ["remove throws", { remove: (k: string) => k === "revmate:basket" }],
    ["remove silently does nothing", { noop: (k: string) => k === "revmate:basket" }],
  ] as const) {
    test(`A → B when ${name}: never relabelled as B's; B reads and writes nothing until it's cleared`, () => {
      const s = filled(A);
      Object.assign(s.f, fault);
      expect(forgetDeparting(A, B, s)).toBe(false);
      expect(s.m.get(OWNER_KEY)).toBe(QUARANTINE);
      noteAccount(B);
      for (const k of PERSONAL_KEYS) expect(personalGet(k, s)).toBeNull();
      expect(personalSet("revmate:basket", "B's", undefined, s)).toBe(false);
      expect(s.m.get("revmate:basket")).toBe("x"); // A's line still there, but unreadable
      // Storage works again: the first use clears A's leftovers, then B owns it.
      for (const k of Object.keys(s.f)) delete s.f[k as keyof Faults];
      expect(personalGet("revmate:basket", s)).toBeNull();
      expect(s.m.get(OWNER_KEY)).toBe(B);
      expect(personalSet("revmate:basket", "B's", undefined, s)).toBe(true);
      expect(personalGet("revmate:basket", s)).toBe("B's");
    });
  }

  test("A → B when the owner label itself can't be written: still unreadable for B", () => {
    const s = filled(A);
    s.f.remove = (k) => k === "revmate:basket";
    s.f.set = (k) => k === OWNER_KEY;
    expect(forgetDeparting(A, B, s)).toBe(false);
    expect(s.m.get(OWNER_KEY)).toBe(A);
    noteAccount(B);
    expect(personalGet("revmate:basket", s)).toBeNull();
  });

  test("owner can't be read: everything reads as empty and nothing is written", () => {
    const s = filled(A);
    noteAccount(A);
    s.f.get = (k) => k === OWNER_KEY;
    expect(personalGet("revmate:basket", s)).toBeNull();
    expect(personalSet("revmate:basket", "y", undefined, s)).toBe(false);
    expect(s.m.get("revmate:basket")).toBe("x");
  });

  test("can't tell who is saved (storage unreadable / async): fails closed", () => {
    const s = filled(A);
    noteAccount(A);
    fence.persisted.uid = () => undefined;
    expect(personalGet("revmate:basket", s)).toBeNull();
    expect(personalSet("revmate:basket", "y", undefined, s)).toBe(false);
  });

  test("this tab still thinks A, but B is already saved (another tab): A reads and writes nothing", () => {
    const s = filled(A);
    noteAccount(A);
    fence.persisted.uid = () => B;
    expect(personalGet("revmate:basket", s)).toBeNull();
    expect(personalSet("revmate:basket", "A late", undefined, s)).toBe(false);
    expect(s.m.get(OWNER_KEY)).toBe(A); // not relabelled
    expect(s.m.get("revmate:basket")).toBe("x");
  });

  test("this tab still thinks A, but A already signed out in another tab: nothing exposed", () => {
    const s = filled(A);
    noteAccount(A);
    fence.persisted.uid = () => null;
    expect(personalGet("revmate:basket", s)).toBeNull();
    expect(personalSet("revmate:basket", "A late", undefined, s)).toBe(false);
  });

  test("late A write after the switch, with storage failing too: never lands as B's", () => {
    const s = filled(A);
    noteAccount(A);
    const f = fenceFor(A);
    s.f.remove = (k) => k === "revmate:basket";
    noteAccount(B);
    forgetDeparting(A, B, s);
    expect(personalSet("revmate:basket", "A late", f, s)).toBe(false);
    expect(personalSet("revmate:basket", "B new", undefined, s)).toBe(false); // quarantined
    expect(personalGet("revmate:basket", s)).toBeNull();
  });

  test("a guest's draft survives into their login, but never into the next member's", () => {
    const s = mem({ "revmate-pending-advert": "guest draft" });
    noteAccount(null);
    expect(personalGet("revmate-pending-advert", s)).toBe("guest draft");
    forgetDeparting(null, A, s);
    noteAccount(A);
    expect(personalGet("revmate-pending-advert", s)).toBe("guest draft");
    forgetDeparting(A, B, s);
    noteAccount(B);
    expect(personalGet("revmate-pending-advert", s)).toBeNull();
    expect(s.m.has("revmate-pending-advert")).toBe(false);
  });

  test("a late write for A (fence captured before an await) never lands for B", () => {
    const s = mem();
    noteAccount(A);
    const f = fenceFor(A);
    noteAccount(B);
    expect(personalSet("revmate:marketPlace", "A's area", f, s)).toBe(false);
    expect(s.m.has("revmate:marketPlace")).toBe(false);
  });

  test("another tab's member owns the storage: this tab (still A) reads and writes nothing", () => {
    const s = mem({ [OWNER_KEY]: B, "revmate:basket": "B's" });
    noteAccount(A);
    expect(personalGet("revmate:basket", s)).toBeNull();
    expect(personalSet("revmate:basket", "A's", undefined, s)).toBe(false);
    expect(s.m.get("revmate:basket")).toBe("B's");
  });

  test("every personal key is read and written only through the owner gate", () => {
    for (const f of [
      "src/lib/marketDeals.ts",
      "src/lib/marketplace.ts",
      "src/lib/pendingAdvert.ts",
      "src/lib/store.ts",
      "src/components/ProfileProgress.tsx",
    ]) {
      expect(src(f)).not.toMatch(
        /localStorage\.(get|set|remove)Item\((PLACE_KEY|COMPARE_KEY|RECENT_KEY|LAST_VISIT_KEY|KEY|SELL_AFTER_ADD_KEY|BASKET_KEY|SNOOZE_KEY)\b/,
      );
    }
    // The in-memory basket (private browsing) is dropped on an account change.
    expect(src("src/lib/store.ts")).toMatch(/onAccountChange\(\(\) => \{\s*memoryBasket = \[\];/);
    // The area lookup (awaits the network/GPS) is fenced.
    expect(
      src("src/components/MarketFinders.tsx").match(/if \(!fence\.alive\(\)\) return/g)?.length,
    ).toBe(2);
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
    push.device.supported = () => true;
    push.device.current = () => st.lookup();
    push.device.ownedBy = (u, e) => st.owned(u, e);
    push.device.deleteRow = async (u, e) => {
      await st.del();
      st.deletes.push(`${u}|${e}`);
      if (st.rows.get(e) === u) {
        st.rows.delete(e);
        return 1;
      }
      return 0;
    };
    return st;
  }
  const gen = () => Number(ls.m.get(push.GEN_KEY) ?? 0);
  const mine = (owner: string, endpoint = E1) =>
    ls.m.set(push.MINE_KEY, JSON.stringify({ owner, endpoint, gen: gen() }));
  // A cross-tab lock like Web Locks (one holder at a time, FIFO, abortable wait).
  function fakeLocks() {
    let chain: Promise<void> = Promise.resolve();
    const api = {
      request: (_n: string, o: { signal?: AbortSignal }, cb: () => Promise<void>) =>
        new Promise<void>((resolve, reject) => {
          let started = false;
          o.signal?.addEventListener("abort", () => {
            if (!started) reject(Object.assign(new Error("aborted"), { name: "AbortError" }));
          });
          const prev = chain;
          let release!: () => void;
          chain = new Promise((r) => (release = r));
          void prev.then(async () => {
            if (o.signal?.aborted) return release();
            started = true;
            try {
              await cb();
              resolve();
            } catch (e) {
              reject(e);
            } finally {
              release();
            }
          });
        }),
    };
    push.lockApi.get = () => api;
    return api;
  }
  beforeEach(() => {
    push.resetPushForTests();
    push.setPushStepTimeoutForTests(60);
    fakeLocks();
  });

  test("no Web Locks: nothing that changes the subscription runs (no false cross-tab promise)", async () => {
    push.lockApi.get = () => null;
    const st = fakeDevice({ owner: A });
    noteAccount(A);
    await expect(push.stopPushFor(A)).rejects.toThrow("can't change notifications safely");
    await expect(push.disablePush(A)).rejects.toThrow("can't change notifications safely");
    expect(st.deletes).toEqual([]);
    expect(st.unsubs).toBe(0);
  });

  test("saved login can't be read (unknown): no delete, no unsubscribe", async () => {
    const st = fakeDevice({ owner: A });
    noteAccount(A);
    push.pushIdentity.stored = () => undefined;
    expect((await push.stopPushFor(A)).device).toBe("unchanged");
    expect(st.deletes).toEqual([]);
    expect(st.unsubs).toBe(0);
  });

  test("another tab already saved B (this tab not told yet): A's cleanup touches nothing", async () => {
    const st = fakeDevice({ owner: B });
    noteAccount(A);
    push.pushIdentity.stored = () => B;
    expect((await push.stopPushFor(A)).device).toBe("unchanged");
    expect(st.unsubs).toBe(0);
    expect(st.deletes).toEqual([]);
  });

  test("A's own subscription: deletes only A's row (user id + address) and unsubscribes", async () => {
    const st = fakeDevice({ owner: A });
    noteAccount(A);
    const r = await push.stopPushFor(A);
    expect(r).toEqual({ device: "stopped", row: "deleted", retry: false });
    expect(st.deletes).toEqual([`${A}|${E1}`]);
    expect(st.unsubs).toBe(1);
    expect(gen()).toBe(1);
  });

  test("subscription here is B's (A never turned it on): A's delete matches nothing, B's is untouched", async () => {
    const st = fakeDevice({ owner: B });
    noteAccount(A);
    const r = await push.stopPushFor(A);
    expect(r).toEqual({ device: "none", row: "none", retry: false });
    expect(st.unsubs).toBe(0);
    expect(st.rows.get(E1)).toBe(B);
  });

  test("owner check and delete both fail: not confirmed, nothing unsubscribed, says so", async () => {
    const st = fakeDevice({ owner: A });
    st.owned = () => Promise.reject(new Error("500"));
    st.del = () => Promise.reject(new Error("500"));
    noteAccount(A);
    const r = await push.stopPushFor(A);
    expect(r).toEqual({ device: "pending", row: "failed", retry: false });
    expect(st.unsubs).toBe(0);
    expect(push.pendingPushCleanup()).toBeNull();
  });

  test("owner check fails but A's row was deleted: that proves it's A's, so it's unsubscribed", async () => {
    const st = fakeDevice({ owner: A });
    st.owned = () => Promise.reject(new Error("500"));
    noteAccount(A);
    expect((await push.stopPushFor(A)).device).toBe("stopped");
    expect(st.unsubs).toBe(1);
  });

  test("server unreachable but this device's own note says A turned it on: unsubscribed", async () => {
    const st = fakeDevice({ owner: A });
    mine(A);
    st.owned = () => Promise.reject(new Error("offline"));
    st.del = () => Promise.reject(new Error("offline"));
    noteAccount(A);
    expect(await push.stopPushFor(A)).toEqual({ device: "stopped", row: "failed", retry: false });
    expect(st.unsubs).toBe(1);
  });

  test("hung lookup with A's note: A's row deleted by that address, exact retry saved, nothing unsubscribed", async () => {
    const st = fakeDevice({ owner: A });
    mine(A);
    st.lookup = () => never();
    noteAccount(A);
    const r = await push.stopPushFor(A);
    expect(r).toEqual({ device: "pending", row: "deleted", retry: true });
    expect(push.pendingPushCleanup()).toEqual({ owner: A, endpoint: E1, gen: 0 });
    expect(st.unsubs).toBe(0);
  });

  test("hung lookup and no note: can't identify anything, no retry with a blank address", async () => {
    const st = fakeDevice({ owner: A });
    st.lookup = () => never();
    noteAccount(A);
    expect(await push.stopPushFor(A)).toEqual({ device: "pending", row: "skipped", retry: false });
    expect(push.pendingPushCleanup()).toBeNull();
    expect(st.deletes).toEqual([]);
  });

  for (const [name, unsub] of [
    ["returns false", () => Promise.resolve(false)],
    ["throws", () => Promise.reject(new Error("x"))],
    ["hangs", () => never<boolean>()],
  ] as const) {
    test(`browser unsubscribe ${name}: pending, retry bound to A + address + generation`, async () => {
      const st = fakeDevice({ owner: A });
      st.unsub = unsub;
      noteAccount(A);
      expect(await push.stopPushFor(A)).toEqual({ device: "pending", row: "deleted", retry: true });
      expect(push.pendingPushCleanup()).toEqual({ owner: A, endpoint: E1, gen: 0 });
    });
  }

  test("retry note can't be saved (storage full): says no retry, never claims one", async () => {
    const st = fakeDevice({ owner: A });
    st.unsub = () => Promise.resolve(false);
    ls.f.set = (k) => k === push.CLEANUP_KEY;
    noteAccount(A);
    expect(await push.stopPushFor(A)).toEqual({ device: "pending", row: "deleted", retry: false });
  });

  test("storage unreadable: the generation can't be checked, so nothing is unsubscribed", async () => {
    const st = fakeDevice({ owner: A });
    ls.f.get = (k) => k === push.GEN_KEY;
    noteAccount(A);
    const r = await push.stopPushFor(A);
    expect(r.device).toBe("pending");
    expect(st.unsubs).toBe(0);
  });

  for (const [step, wire] of [
    [
      "lookup",
      (st: ReturnType<typeof fakeDevice>, d: Promise<void>) => {
        const real = st.lookup;
        st.lookup = () => d.then(real);
      },
    ],
    [
      "owner check",
      (st: ReturnType<typeof fakeDevice>, d: Promise<void>) => {
        const real = st.owned;
        st.owned = (u, e) => d.then(() => real(u, e));
      },
    ],
    [
      "row delete",
      (st: ReturnType<typeof fakeDevice>, d: Promise<void>) => {
        st.del = () => d;
      },
    ],
  ] as const) {
    test(`B signs in while A's ${step} is slow: A's cleanup stops, B's subscription untouched`, async () => {
      push.setPushStepTimeoutForTests(1000);
      const st = fakeDevice({ owner: B });
      noteAccount(A);
      const d = deferred<void>();
      wire(st, d.promise);
      const run = push.stopPushFor(A);
      await tick(5);
      noteAccount(B);
      d.resolve();
      expect((await run).device).toBe("unchanged");
      expect(st.unsubs).toBe(0);
      expect(st.rows.get(E1)).toBe(B);
    });
  }

  test("retry as a guest finishes A's confirmed leftover (same address, nobody subscribed since)", async () => {
    const st = fakeDevice();
    ls.m.set(push.CLEANUP_KEY, JSON.stringify({ owner: A, endpoint: E1, gen: 0 }));
    noteAccount(null);
    expect(await push.retryPushCleanup()).toBe("done");
    expect(st.unsubs).toBe(1);
    expect(push.pendingPushCleanup()).toBeNull();
  });

  test("retry after B subscribed again (even at the same address): generation moved, untouched", async () => {
    const st = fakeDevice({ owner: B });
    ls.m.set(push.CLEANUP_KEY, JSON.stringify({ owner: A, endpoint: E1, gen: 0 }));
    ls.m.set(push.GEN_KEY, "1"); // B's subscribe (another tab) bumped it
    noteAccount(B);
    expect(await push.retryPushCleanup()).toBe("done");
    expect(st.unsubs).toBe(0);
  });

  test("retry: a different address now, or B owns it: cleared, untouched", async () => {
    let st = fakeDevice({ endpoint: E2 });
    ls.m.set(push.CLEANUP_KEY, JSON.stringify({ owner: A, endpoint: E1, gen: 0 }));
    noteAccount(null);
    expect(await push.retryPushCleanup()).toBe("done");
    expect(st.unsubs).toBe(0);
    fence.resetFenceForTests();
    st = fakeDevice({ owner: B });
    ls.m.set(push.CLEANUP_KEY, JSON.stringify({ owner: A, endpoint: E1, gen: 0 }));
    noteAccount(B);
    expect(await push.retryPushCleanup()).toBe("done");
    expect(st.unsubs).toBe(0);
  });

  test("retry: B signed in and B's owner check fails: kept, untouched", async () => {
    const st = fakeDevice();
    st.owned = () => Promise.reject(new Error("500"));
    ls.m.set(push.CLEANUP_KEY, JSON.stringify({ owner: A, endpoint: E1, gen: 0 }));
    noteAccount(B);
    expect(await push.retryPushCleanup()).toBe("kept");
    expect(st.unsubs).toBe(0);
  });

  test("retry started as a guest, B signs in during the slow lookup: kept, untouched", async () => {
    push.setPushStepTimeoutForTests(1000);
    const st = fakeDevice({ owner: B });
    const d = deferred<void>();
    const real = st.lookup;
    st.lookup = () => d.promise.then(real);
    ls.m.set(push.CLEANUP_KEY, JSON.stringify({ owner: A, endpoint: E1, gen: 0 }));
    noteAccount(null);
    const run = push.retryPushCleanup();
    await tick(5);
    noteAccount(B);
    d.resolve();
    expect(await run).toBe("kept");
    expect(st.unsubs).toBe(0);
  });

  test("a timed-out unsubscribe keeps the device locked (all tabs) until it really finishes", async () => {
    fakeLocks();
    const st = fakeDevice({ owner: A });
    const late = deferred<boolean>();
    st.unsub = () => late.promise;
    noteAccount(A);
    expect((await push.stopPushFor(A)).device).toBe("pending");
    expect(push.outstandingPushSteps()).toBe(1);
    // Another tab (or an enable here) can't get in while it may still finish.
    await expect(push.exclusive(async () => "in", 80)).rejects.toThrow("wait for another tab");
    late.resolve(true);
    await tick(5);
    expect(push.outstandingPushSteps()).toBe(0);
    expect(await push.exclusive(async () => "in", 80)).toBe("in");
  });

  test("cross-tab: another tab holding the device lock makes sign-out's cleanup give up in time", async () => {
    const locks = fakeLocks();
    fakeDevice({ owner: A });
    noteAccount(A);
    const other = deferred<void>();
    void locks.request("revmate:push-device", {}, () => other.promise);
    await expect(push.stopPushFor(A)).rejects.toThrow("wait for another tab");
    other.resolve();
  });

  test("disable: B's settings switch never unsubscribes a subscription that isn't B's", async () => {
    const st = fakeDevice({ owner: A });
    noteAccount(B);
    await push.disablePush(B);
    expect(st.deletes).toEqual([`${B}|${E1}`]);
    expect(st.unsubs).toBe(0);
    expect(st.rows.get(E1)).toBe(A);
  });

  test("disable: own subscription → own row deleted and unsubscribed; switch account mid-way → stops", async () => {
    let st = fakeDevice({ owner: B });
    noteAccount(B);
    await push.disablePush(B);
    expect(st.unsubs).toBe(1);
    fence.resetFenceForTests();
    ls.m.clear();
    push.setPushStepTimeoutForTests(1000);
    st = fakeDevice({ owner: B });
    noteAccount(B);
    const d = deferred<void>();
    st.del = () => d.promise;
    const run = push.disablePush(B);
    await tick(5);
    noteAccount(A);
    d.resolve();
    await expect(run).rejects.toThrow("switched account");
    expect(st.unsubs).toBe(0);
  });

  test("disable: owner check error is honoured (throws), nothing removed", async () => {
    const st = fakeDevice({ owner: B });
    st.owned = () => Promise.reject(new Error("500"));
    noteAccount(B);
    await expect(push.disablePush(B)).rejects.toThrow();
    expect(st.unsubs).toBe(0);
    expect(st.deletes).toEqual([]);
  });
});

describe("signing out: bounded and honest", () => {
  const KEY = "sb-test-auth-token";
  const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString("base64url");
  const sess = (id: string) =>
    JSON.stringify({
      access_token: `${b64({ alg: "HS256" })}.${b64({ sub: id, session_id: `s-${id}`, exp: 4e9 })}.x`,
      refresh_token: `r-${id}`,
      expires_at: 4e9,
      user: { id },
    });
  function auth(owner: string | null) {
    const s = mem(owner ? { [KEY]: sess(owner) } : {});
    const announced: string[] = [];
    return {
      s,
      announced,
      a: {
        storage: s,
        storageKey: KEY,
        url: "https://auth.example.invalid/auth/v1",
        headers: {},
        fetch: (async () => new Response(null, { status: 204 })) as unknown as typeof fetch,
        _notifyAllSubscribers: async (e: string) => void announced.push(e),
      },
    };
  }

  test("push cleanup that never finishes is cut off; sign-out still completes and says so", async () => {
    const { s, a } = auth(A);
    noteAccount(A);
    const r = await so.signOutEverywhere(
      null,
      { userId: A },
      {
        auth: a,
        stopPush: () => never(),
        pushTimeoutMs: 50,
      },
    );
    expect(r.state).toBe("signed-out");
    expect(r.push.device).toBe("pending");
    expect(s.m.has(KEY)).toBe(false);
    expect(so.signOutMessage(r)).toContain("may still show your notifications");
  });

  test("push cleanup reports someone else is signed in now: nothing more is done", async () => {
    const { s, a, announced } = auth(A);
    noteAccount(A);
    const r = await so.signOutEverywhere(
      null,
      { userId: A },
      {
        auth: a,
        stopPush: async () => ({ device: "unchanged", row: "skipped", retry: false }),
      },
    );
    expect(r.state).toBe("skipped");
    expect(s.m.has(KEY)).toBe(true);
    expect(announced).toEqual([]);
  });

  test("asking to sign out A while B is signed in does nothing", async () => {
    const { s, a } = auth(B);
    noteAccount(B);
    let pushed = false;
    const r = await so.signOutEverywhere(
      null,
      { userId: A },
      {
        auth: a,
        stopPush: async () => ((pushed = true), { device: "none", row: "skipped", retry: false }),
      },
    );
    expect(r.state).toBe("skipped");
    expect(pushed).toBe(false);
    expect(s.m.has(KEY)).toBe(true);
  });

  test("messages never claim more than was confirmed", () => {
    const none = { device: "none", row: "skipped", retry: false } as const;
    expect(
      so.signOutMessage({ state: "signed-out", serverConfirmed: true, push: none }),
    ).toBeNull();
    expect(so.signOutMessage({ state: "skipped", serverConfirmed: false, push: none })).toBeNull();
    expect(so.signOutMessage({ state: "blocked", serverConfirmed: true, push: none })).toContain(
      "couldn't sign you out",
    );
    expect(
      so.signOutMessage({
        state: "signed-out",
        serverConfirmed: true,
        push: { device: "pending", row: "deleted", retry: true },
      }),
    ).toContain("will try to stop them next time");
    expect(
      so.signOutMessage({
        state: "signed-out",
        serverConfirmed: true,
        push: { device: "pending", row: "failed", retry: false },
      }),
    ).toContain("turn off notifications");
    expect(
      so.signOutMessage({ state: "signed-out", serverConfirmed: false, push: none }),
    ).toContain("couldn't reach RevMate");
  });
});

describe("wiring", () => {
  test("the SDK's own signOut()/getUser() aren't used for signing out or the 401 check", () => {
    const hits = execSync(`grep -rln "auth.signOut(" src || true`, { cwd: `${import.meta.dir}/..` })
      .toString()
      .trim();
    expect(hits).toBe("");
    for (const f of ["src/lib/signOut.ts", "src/lib/authSession.ts", "src/routes/diagnose.tsx"])
      expect(src(f)).not.toMatch(/auth\.(getUser|signOut|refreshSession)\(/);
  });

  test("the fence registers before anything else, and root clears the cache in the same tick", () => {
    expect(src("src/lib/accountFence.ts")).toContain(
      "supabase.auth.onAuthStateChange((_event, session) => {",
    );
    expect(src("src/routes/__root.tsx")).toMatch(
      /onAccountChange\(\(\) => \{\s*void queryClient\.cancelQueries\(\);\s*queryClient\.getMutationCache\(\)\.clear\(\);\s*queryClient\.clear\(\);/,
    );
  });

  test("Fix a problem gates the 401 outcome on its own check token and the account", () => {
    const d = src("src/routes/diagnose.tsx");
    expect(d).toMatch(
      /const check = \+\+loginCheckRef\.current;\s*const login = await checkLoginAfterRejection\(queryClient, uid\);[\s\S]{0,250}if \(check !== loginCheckRef\.current \|\| login === "stale"\) return;/,
    );
    expect(d.match(/loginCheckRef\.current \+= 1;/g)?.length).toBe(2);
    expect(d).toContain("loginCheckRef.current = check;");
  });

  test("push row deletes are owner-scoped everywhere", () => {
    const p = src("src/lib/push.ts");
    expect(p).toMatch(/\.delete\(\)\s*\.eq\("endpoint", endpoint\)\s*\.eq\("user_id", userId\)/);
    expect(p.match(/\.delete\(\)/g)?.length).toBe(1);
  });

  test("sign-out's removal and the app's own sign-ins share the cross-tab login lock", () => {
    expect(src("src/lib/signOut.ts")).toMatch(
      /withAuthLock\(\s*async \(\) => \{[\s\S]{0,200}return forgetLoginIfSame\(login, auth\);\s*\},\s*\{ required: true/,
    );
    for (const f of [
      "src/routes/login.tsx",
      "src/routes/signup.tsx",
      "src/components/AccountSecurity.tsx",
    ])
      expect(src(f)).not.toMatch(/await supabase\.auth\.signInWithPassword\(/);
    expect(src("src/routes/signup.tsx")).toMatch(
      /withAuthLock\(\(\) =>\s*supabase\.auth\.signUp\(/,
    );
    expect(src("src/components/GoogleSignInButton.tsx")).toMatch(
      /withAuthLock\(\(\) =>\s*lovable\.auth\.signInWithOAuth/,
    );
    // the app never broadcasts SIGNED_OUT through the SDK channel
    expect(src("src/lib/authSession.ts")).toContain(
      '_notifyAllSubscribers("SIGNED_OUT", null, false)',
    );
    expect(src("src/lib/authSession.ts")).not.toContain(
      '_notifyAllSubscribers("SIGNED_OUT", null, true)',
    );
    // late SIGNED_OUT while a login is saved is ignored by the fence and useAuth
    expect(src("src/lib/accountFence.ts")).toContain(
      "if (uid === null && accountEventIsStale(persisted.uid())) return;",
    );
    expect(src("src/hooks/useAuth.tsx")).toContain(
      'if (!next && typeof storedUidNow() === "string")',
    );
  });

  test("every sign-out caller acts only on its own result (no toast/route when skipped)", () => {
    expect(src("src/components/TopNav.tsx")).toMatch(/if \(result\.state === "skipped"\) return;/);
    expect(src("src/components/TopNav.tsx")).toMatch(
      /if \(result\.state !== "signed-out"\) \{\s*toast\.error\(msg\);\s*return;/,
    );
    expect(src("src/components/ConsentGate.tsx")).toMatch(
      /if \(out\.state === "skipped"\) return;/,
    );
    expect(src("src/components/AccountSecurity.tsx")).toMatch(
      /if \(out\.state === "skipped"\) return;/,
    );
    expect(src("src/components/AccountSecurity.tsx")).toContain(
      'if (out.state === "signed-out") navigate',
    );
  });
});
