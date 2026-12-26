import { supabase } from "@/integrations/supabase/client";
import { currentAccount, fenceFor, type Fence } from "@/lib/accountFence";
import { storedUidNow } from "@/lib/authSession";

// Phone push notifications (Web Push). On iPhone this only works once
// RevMate has been added to the Home Screen (iOS 16.4+); Android and
// desktop browsers work straight from the browser.

export function isPushSupported(): boolean {
  return (
    typeof window !== "undefined" &&
    "serviceWorker" in navigator &&
    "PushManager" in window &&
    "Notification" in window
  );
}

/** iPhone/iPad Safari that hasn't been added to the Home Screen yet. */
export function needsHomeScreenInstall(): boolean {
  if (typeof window === "undefined") return false;
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
  const standalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  return ios && !standalone;
}

function base64UrlToUint8Array(base64Url: string): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (base64Url.length % 4)) % 4);
  const base64 = (base64Url + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(base64);
  const bytes = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  return bytes;
}

async function getRegistration() {
  return navigator.serviceWorker.register("/sw.js");
}

// ---- This device's subscription -------------------------------------------
// Rules, because a phone is often shared:
//   - Work on the subscription holds a device-wide lock (Web Locks: every
//     tab), so two tabs never race. A step that timed out but may still
//     finish (unsubscribe) keeps the lock until it settles, so nothing new
//     can be subscribed underneath it.
//   - Every step is time-limited, and after every await the work checks it's
//     still for the same member (this tab's fence and the stored login).
//   - A subscription is only removed when it is confirmed to be the leaving
//     member's (their row on the server, or this device's own note that they
//     turned it on), still has the same address, and no one has subscribed
//     since (a device-wide generation number). Anything ambiguous is left
//     alone and reported as not confirmed.

export const STEP_TIMEOUT_MS = 4000;
let stepTimeout = STEP_TIMEOUT_MS;
/** Test hook. */
export function setPushStepTimeoutForTests(ms: number) {
  stepTimeout = ms;
}
export class PushStepTimeout extends Error {
  constructor(step: string) {
    super(`Timed out: ${step}`);
  }
}
let outstanding = 0;
/** Risky steps (unsubscribe) that timed out but haven't finished yet, in this tab. */
export const outstandingPushSteps = () => outstanding;

type Keep = (late: Promise<unknown>) => void;

/** Time-limits one step. A risky step that times out is handed to `keep` so the lock waits for it. */
export async function bounded<T>(step: string, p: Promise<T>, keep?: Keep): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let timedOut = false;
  const tracked = p.finally(() => {
    if (timedOut && keep) outstanding -= 1;
  });
  tracked.catch(() => {});
  try {
    return await Promise.race([
      tracked,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
          timedOut = true;
          if (keep) {
            outstanding += 1;
            keep(tracked);
          }
          reject(new PushStepTimeout(step));
        }, stepTimeout);
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}

/** Test helper: a fresh tab (forgets this tab's late-step count). */
export function resetPushForTests() {
  outstanding = 0;
}

const LOCK = "revmate:push-device";
type LockManagerLike = {
  request: (
    name: string,
    opts: { signal?: AbortSignal },
    cb: () => Promise<void>,
  ) => Promise<unknown>;
};
/** Swappable for tests (null = no Web Locks: per-tab queue only). */
export const lockApi: { get: () => LockManagerLike | null } = {
  get: () =>
    typeof navigator !== "undefined" && "locks" in navigator
      ? (navigator.locks as unknown as LockManagerLike)
      : null,
};

/**
 * Runs `fn` holding the device-wide lock; gives up waiting for it after
 * `waitMs`. The caller gets `fn`'s result as soon as it's ready; the lock
 * is held on until any late risky step has settled.
 */
export function exclusive<T>(fn: (keep: Keep) => Promise<T>, waitMs = stepTimeout * 2): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const body = async () => {
      const late: Promise<unknown>[] = [];
      try {
        resolve(await fn((p) => late.push(p)));
      } catch (e) {
        reject(e);
      }
      await Promise.allSettled(late);
    };
    const locks = lockApi.get();
    if (!locks) {
      // No Web Locks: a per-tab queue can't keep two tabs apart, so nothing
      // that changes the subscription runs (every push-capable browser
      // RevMate supports has Web Locks).
      reject(new NoDeviceLock());
      return;
    }
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), waitMs);
    locks
      .request(LOCK, { signal: ctl.signal }, async () => {
        clearTimeout(timer);
        await body();
      })
      .catch((e: unknown) => {
        clearTimeout(timer);
        reject(
          (e as { name?: string })?.name === "AbortError"
            ? new PushStepTimeout("wait for another tab")
            : e,
        );
      });
  });
}

export class NoDeviceLock extends Error {
  constructor() {
    super("This browser can't change notifications safely. Update it and try again.");
  }
}

type DeviceSub = {
  endpoint: string;
  unsubscribe: () => Promise<boolean>;
  toJSON?: () => PushSubscriptionJSON;
};
/** Swappable for tests. */
export const device = {
  supported: () => isPushSupported(),
  async current(): Promise<DeviceSub | null> {
    if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return null;
    const reg = await navigator.serviceWorker.getRegistration("/sw.js");
    return ((await reg?.pushManager.getSubscription()) as DeviceSub | null) ?? null;
  },
  async ownedBy(userId: string, endpoint: string): Promise<boolean> {
    const { data, error } = await supabase
      .from("push_subscriptions")
      .select("id")
      .eq("endpoint", endpoint)
      .eq("user_id", userId)
      .maybeSingle();
    if (error) throw error;
    return !!data;
  },
  /** Deletes only `userId`'s row for `endpoint`; returns how many went. */
  async deleteRow(userId: string, endpoint: string): Promise<number> {
    const { data, error } = await supabase
      .from("push_subscriptions")
      .delete()
      .eq("endpoint", endpoint)
      .eq("user_id", userId)
      .select("id");
    if (error) throw error;
    return data?.length ?? 0;
  },
  storage: (): Pick<Storage, "getItem" | "setItem" | "removeItem"> | null => {
    try {
      return typeof localStorage === "undefined" ? null : localStorage;
    } catch {
      return null;
    }
  },
};

// Device-wide notes (shared by every tab), each verified after writing.
export const GEN_KEY = "revmate:push-gen"; // bumped whenever this device subscribes or unsubscribes
export const MINE_KEY = "revmate:push-mine"; // {owner, endpoint, gen}: who turned the current one on
export const CLEANUP_KEY = "revmate:push-cleanup"; // {owner, endpoint, gen}: confirmed theirs, not yet removed
type Note = { owner: string; endpoint: string; gen: number };

function readJson<T>(key: string): { ok: true; v: T | null } | { ok: false } {
  const s = device.storage();
  if (!s) return { ok: false };
  try {
    const raw = s.getItem(key);
    return { ok: true, v: raw == null ? null : (JSON.parse(raw) as T) };
  } catch {
    return { ok: false };
  }
}
function writeJson(key: string, v: unknown): boolean {
  const s = device.storage();
  if (!s) return false;
  try {
    const text = v == null ? null : JSON.stringify(v);
    if (text == null) s.removeItem(key);
    else s.setItem(key, text);
    return s.getItem(key) === text;
  } catch {
    return false;
  }
}
const isNote = (v: unknown): v is Note =>
  !!v &&
  typeof (v as Note).owner === "string" &&
  typeof (v as Note).endpoint === "string" &&
  typeof (v as Note).gen === "number";

/** null = can't read it (then nothing is removed). */
function readGen(): number | null {
  const r = readJson<number>(GEN_KEY);
  if (!r.ok) return null;
  return typeof r.v === "number" ? r.v : 0;
}
function bumpGen(): boolean {
  const g = readGen();
  return g !== null && writeJson(GEN_KEY, g + 1);
}
function readNote(key: string): Note | null | undefined {
  const r = readJson<unknown>(key);
  if (!r.ok) return undefined;
  return isNote(r.v) ? r.v : null;
}

/** Read-only view for tests and the sign-out message. */
export const pendingPushCleanup = () => readNote(CLEANUP_KEY) ?? null;

/** Still working for `who`: this tab's fence and the stored login (shared by tabs) agree. */
function stillFor(who: string | null, fence: Fence): boolean {
  if (!fence.alive()) return false;
  // Unknown (storage unreadable or not readable synchronously) never
  // permits a change.
  return pushIdentity.stored() === who;
}
/** Where the saved login is read from (swappable in tests). */
export const pushIdentity = { stored: (): string | null | undefined => storedUidNow() };

const lookUp = () => bounded("find this device's subscription", device.current());

/** Unsubscribes `endpoint` only if it's still this device's and nobody subscribed since `gen`. */
async function unsubscribeExactly(endpoint: string, gen: number, keep: Keep, ok: () => boolean) {
  const now = await lookUp();
  if (!ok()) throw new Error("account changed");
  if (!now || now.endpoint !== endpoint) return "gone" as const;
  if (readGen() !== gen) throw new Error("subscription changed");
  const done = await bounded("unsubscribe", now.unsubscribe(), keep);
  if (done !== true) throw new Error("The browser didn't remove the subscription.");
  // If this can't be saved it's still safe: the subscription is gone, and a
  // new one can only be made after enablePush has moved the generation.
  bumpGen();
  return "done" as const;
}

export type CleanupResult = {
  /**
   * none: no subscription of theirs here; stopped: confirmed removed;
   * pending: couldn't confirm (they may still get notifications here);
   * unchanged: someone else is signed in now, nothing touched.
   */
  device: "none" | "stopped" | "pending" | "unchanged";
  /** Their row on the server. */
  row: "deleted" | "none" | "failed" | "skipped";
  /** A retry is saved for the next start (only for a subscription confirmed theirs). */
  retry: boolean;
};

/**
 * Stops this device's notifications for the member who is leaving. Call it
 * while they're still signed in. Only their row (by user id + address) is
 * deleted, and the browser is unsubscribed only if the subscription is
 * confirmed theirs and unchanged.
 */
export function stopPushFor(owner: string, fence: Fence = fenceFor(owner)): Promise<CleanupResult> {
  const ok = () => stillFor(owner, fence);
  const unchanged: CleanupResult = { device: "unchanged", row: "skipped", retry: false };
  return exclusive(async (keep) => {
    if (!ok()) return unchanged;
    const gen = readGen();
    const mine = readNote(MINE_KEY);
    let sub: DeviceSub | null | undefined;
    try {
      sub = await lookUp();
    } catch {
      sub = undefined; // can't tell
    }
    if (!ok()) return unchanged;
    if (sub === null) {
      if (mine?.owner === owner) writeJson(MINE_KEY, null);
      return { device: "none", row: "skipped", retry: false };
    }
    // Which address: the browser's answer, else this device's note of theirs.
    const endpoint = sub?.endpoint ?? (mine?.owner === owner ? mine.endpoint : null);
    if (!endpoint) return { device: "pending", row: "skipped", retry: false };

    let owned = !!mine && mine.owner === owner && mine.endpoint === endpoint && mine.gen === gen;
    if (!owned) {
      try {
        owned = await bounded("check owner", device.ownedBy(owner, endpoint));
      } catch {
        /* unknown: treated as not theirs */
      }
      if (!ok()) return unchanged;
    }
    let row: CleanupResult["row"];
    try {
      row =
        (await bounded("delete row", device.deleteRow(owner, endpoint))) > 0 ? "deleted" : "none";
    } catch {
      row = "failed";
    }
    if (!ok()) return { ...unchanged, row };
    if (row === "deleted") owned = true; // their row for this address existed
    if (!owned) {
      // Not confirmed theirs (someone else's, or the server couldn't say):
      // never unsubscribe it. If it might be theirs, say so.
      return { device: row === "none" ? "none" : "pending", row, retry: false };
    }
    if (gen === null || sub === undefined) {
      const retry = gen !== null && writeJson(CLEANUP_KEY, { owner, endpoint, gen });
      return { device: "pending", row, retry };
    }
    try {
      await unsubscribeExactly(endpoint, gen, keep, ok);
      if (readNote(MINE_KEY)?.endpoint === endpoint) writeJson(MINE_KEY, null);
      if (readNote(CLEANUP_KEY)?.endpoint === endpoint) writeJson(CLEANUP_KEY, null);
      return { device: "stopped", row, retry: false };
    } catch {
      if (!ok()) return { ...unchanged, row };
      const retry = writeJson(CLEANUP_KEY, { owner, endpoint, gen });
      return { device: "pending", row, retry };
    }
  });
}

/**
 * On start and after each account change: finish a cleanup that couldn't
 * complete. Only the exact address recorded, only if nobody has subscribed
 * on this device since, never one the signed-in member owns. Keeps the
 * retry whenever it can't tell.
 */
export function retryPushCleanup(): Promise<"none" | "done" | "kept"> {
  return exclusive(async (keep) => {
    const job = readNote(CLEANUP_KEY);
    if (job === undefined) return "kept";
    if (!job) return "none";
    const who = currentAccount();
    const fence = fenceFor(who);
    const ok = () => stillFor(who, fence);
    const gen = readGen();
    if (gen === null) return "kept";
    if (gen !== job.gen) {
      writeJson(CLEANUP_KEY, null); // the device has subscribed/unsubscribed since: not ours to touch
      return "done";
    }
    let sub: DeviceSub | null;
    try {
      sub = await lookUp();
    } catch {
      return "kept";
    }
    if (!ok()) return "kept";
    if (!sub || sub.endpoint !== job.endpoint) {
      writeJson(CLEANUP_KEY, null);
      return "done";
    }
    if (who && who !== job.owner) {
      try {
        if (await bounded("check owner", device.ownedBy(who, sub.endpoint))) {
          writeJson(CLEANUP_KEY, null); // now the signed-in member's own
          return "done";
        }
      } catch {
        return "kept";
      }
      if (!ok()) return "kept";
    }
    if (who === job.owner) {
      try {
        await bounded("delete row", device.deleteRow(job.owner, job.endpoint));
      } catch {
        /* unsubscribing still stops delivery */
      }
      if (!ok()) return "kept";
    }
    try {
      await unsubscribeExactly(job.endpoint, job.gen, keep, ok);
      writeJson(CLEANUP_KEY, null);
      if (readNote(MINE_KEY)?.endpoint === job.endpoint) writeJson(MINE_KEY, null);
      return "done";
    } catch {
      return "kept";
    }
  });
}

/**
 * Whether this device gets *this member's* notifications: a subscription
 * here and a row for it that they own (RLS shows them only their own).
 */
export async function isPushEnabledOnThisDevice(userId: string): Promise<boolean> {
  if (!isPushSupported() || Notification.permission !== "granted") return false;
  const sub = await lookUp();
  if (!sub) return false;
  return bounded("check owner", device.ownedBy(userId, sub.endpoint));
}

export class AccountChanged extends Error {
  constructor() {
    super("You've switched account. Try again.");
  }
}

export async function enablePush(userId: string) {
  if (!isPushSupported()) throw new Error("This browser doesn't support push notifications.");
  const fence = fenceFor(userId);
  const ok = () => stillFor(userId, fence);
  const permission = await Notification.requestPermission();
  if (permission !== "granted") {
    throw new Error("Notifications are blocked — allow them for RevMate in your phone's settings.");
  }
  const { data, error } = await supabase.functions.invoke<{ publicKey?: string }>("send-push", {
    method: "GET",
  });
  if (error || !data?.publicKey) {
    throw new Error("Phone notifications aren't switched on for RevMate yet.");
  }
  const publicKey = data.publicKey;
  return exclusive(async (keep) => {
    if (!ok()) throw new AccountChanged();
    if (outstanding > 0) {
      throw new Error("Still finishing the last change on this device. Try again in a moment.");
    }
    const registration = await bounded("register", getRegistration());
    await bounded("service worker ready", navigator.serviceWorker.ready);
    const gen = readGen();
    if (gen === null) throw new Error("This browser's storage isn't available.");
    // A subscription here that isn't this member's (someone else used this
    // device) is replaced, never taken over.
    let existing = (await lookUp()) as PushSubscription | null;
    if (!ok()) throw new AccountChanged();
    if (existing && !(await bounded("check owner", device.ownedBy(userId, existing.endpoint)))) {
      if (!ok()) throw new AccountChanged();
      await unsubscribeExactly(existing.endpoint, gen, keep, ok);
      existing = null;
    }
    if (!ok()) throw new AccountChanged();
    let subscription = existing;
    if (!subscription) {
      // Move the generation BEFORE a new subscription exists, so no older
      // retry note can ever match it. Can't record it → don't subscribe.
      if (!bumpGen()) throw new Error("This browser's storage isn't available.");
      if (!ok()) throw new AccountChanged();
      // Held under the lock even if it finishes late.
      subscription = await bounded(
        "subscribe",
        registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: base64UrlToUint8Array(publicKey),
        }),
        keep,
      );
    }
    if (!ok()) throw new AccountChanged(); // a subscription with no row gets nothing
    const json = subscription.toJSON();
    const { error: saveError } = await bounded(
      "save",
      Promise.resolve(
        supabase.from("push_subscriptions").upsert(
          {
            user_id: userId,
            endpoint: subscription.endpoint,
            p256dh: json.keys?.["p256dh"] ?? "",
            auth: json.keys?.["auth"] ?? "",
            user_agent: navigator.userAgent.slice(0, 300),
          },
          { onConflict: "endpoint" },
        ),
      ),
      keep,
    );
    if (saveError) throw saveError;
    // This device's own proof of who turned it on. If it can't be saved,
    // sign-out falls back to asking the server (and leaves the subscription
    // alone if the server can't say), so it never widens what gets removed.
    const now = readGen();
    if (now !== null)
      writeJson(MINE_KEY, { owner: userId, endpoint: subscription.endpoint, gen: now });
    const job = readNote(CLEANUP_KEY);
    if (job && job.endpoint !== subscription.endpoint) writeJson(CLEANUP_KEY, null);
  });
}

/**
 * Settings switch off: delete this member's row and, if the subscription is
 * confirmed theirs and unchanged, unsubscribe. Throws if that can't be done.
 */
export function disablePush(userId: string) {
  if (!device.supported()) return Promise.resolve();
  const fence = fenceFor(userId);
  const ok = () => stillFor(userId, fence);
  return exclusive(async (keep) => {
    if (!ok()) throw new AccountChanged();
    const gen = readGen();
    const sub = await lookUp();
    if (!ok()) throw new AccountChanged();
    if (!sub) return;
    const owned = await bounded("check owner", device.ownedBy(userId, sub.endpoint));
    if (!ok()) throw new AccountChanged();
    await bounded("delete row", device.deleteRow(userId, sub.endpoint));
    if (!ok()) throw new AccountChanged();
    if (!owned) return; // not theirs: nothing of theirs left to stop here
    if (gen === null) throw new Error("This browser's storage isn't available.");
    await unsubscribeExactly(sub.endpoint, gen, keep, ok);
    if (readNote(MINE_KEY)?.endpoint === sub.endpoint) writeJson(MINE_KEY, null);
  });
}
