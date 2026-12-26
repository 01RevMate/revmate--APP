import { supabase } from "@/integrations/supabase/client";
import { fenceFor } from "@/lib/accountFence";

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
// Everything that reads or changes it runs one at a time (`serial`), and
// every step is time-limited (`bounded`) so a stuck browser or server can't
// block sign-out. A step that timed out may still finish later: while one
// is outstanding, turning notifications on for someone waits rather than
// risk the late step undoing the new subscription.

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
/** Steps that timed out but haven't finished yet. */
export const outstandingPushSteps = () => outstanding;

/**
 * Time-limits one step. `risky` steps (unsubscribe) are counted while they
 * run on after timing out, because finishing late could remove the next
 * member's subscription; lookups and owner-scoped deletes can't, so a hung
 * one never blocks anything.
 */
export async function bounded<T>(step: string, p: Promise<T>, risky = false): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let timedOut = false;
  const tracked = p.finally(() => {
    if (timedOut && risky) outstanding -= 1;
  });
  try {
    return await Promise.race([
      tracked,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
          timedOut = true;
          if (risky) outstanding += 1;
          reject(new PushStepTimeout(step));
        }, stepTimeout);
      }),
    ]);
  } finally {
    clearTimeout(timer);
    tracked.catch(() => {});
  }
}

let queue: Promise<unknown> = Promise.resolve();
export function serial<T>(fn: () => Promise<T>): Promise<T> {
  const run = queue.then(fn, fn);
  queue = run.catch(() => {});
  return run;
}

type DeviceSub = {
  endpoint: string;
  unsubscribe: () => Promise<boolean>;
  toJSON?: () => PushSubscriptionJSON;
};
/** Swappable for tests. */
export const device = {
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
  async deleteRow(userId: string, endpoint: string): Promise<void> {
    const { error } = await supabase
      .from("push_subscriptions")
      .delete()
      .eq("endpoint", endpoint)
      .eq("user_id", userId);
    if (error) throw error;
  },
};

const lookUp = () => bounded("find this device's subscription", device.current());

/** Unsubscribes only if `endpoint` is still this device's subscription. */
async function unsubscribeIfStill(endpoint: string): Promise<"done" | "gone"> {
  const now = await lookUp();
  if (!now || now.endpoint !== endpoint) return "gone";
  const ok = await bounded("unsubscribe", now.unsubscribe(), true);
  if (ok !== true) throw new Error("The browser didn't remove the subscription.");
  return "done";
}

// A cleanup that couldn't finish, retried on the next start. Bound to the
// member it was for and the exact subscription address.
export const CLEANUP_KEY = "revmate:push-cleanup";
type Cleanup = { owner: string; endpoint: string | null };
function readCleanup(): Cleanup | null {
  try {
    const v = JSON.parse(localStorage.getItem(CLEANUP_KEY) ?? "null") as Cleanup | null;
    return v && typeof v.owner === "string" ? v : null;
  } catch {
    return null;
  }
}
function writeCleanup(v: Cleanup | null) {
  try {
    if (v) localStorage.setItem(CLEANUP_KEY, JSON.stringify(v));
    else localStorage.removeItem(CLEANUP_KEY);
  } catch {
    /* storage unavailable */
  }
}
/** Read-only view for tests and the sign-out message. */
export const pendingPushCleanup = () => readCleanup();

export type CleanupResult = {
  /** none: no subscription here; stopped: this device won't get their notifications; pending: couldn't confirm. */
  device: "none" | "stopped" | "pending";
  /** Their row on the server (send-push also deletes it once the browser has unsubscribed). */
  row: "deleted" | "failed" | "skipped";
};

/**
 * Stops this device's notifications for the member who is leaving. Call it
 * while they're still signed in: their row is deleted (only theirs, by
 * user id) and the browser unsubscribed, but only if it's still the same
 * subscription. Anything that can't be confirmed is left for a retry.
 */
export function stopPushFor(owner: string): Promise<CleanupResult> {
  return serial(async () => {
    let sub: DeviceSub | null;
    try {
      sub = await lookUp();
    } catch {
      writeCleanup({ owner, endpoint: null });
      return { device: "pending", row: "skipped" };
    }
    if (!sub) {
      if (readCleanup()?.owner === owner) writeCleanup(null);
      return { device: "none", row: "skipped" };
    }
    const endpoint = sub.endpoint;
    let row: CleanupResult["row"] = "deleted";
    try {
      await bounded("delete row", device.deleteRow(owner, endpoint));
    } catch {
      row = "failed"; // the browser unsubscribe below still stops delivery
    }
    try {
      await unsubscribeIfStill(endpoint);
      writeCleanup(null);
      return { device: "stopped", row };
    } catch {
      writeCleanup({ owner, endpoint });
      return { device: "pending", row };
    }
  });
}

/**
 * On start (and after each account change): finish a cleanup that couldn't
 * complete. It only touches the exact subscription it was for, never one
 * the signed-in member owns, and keeps the retry if it can't tell.
 */
export function retryPushCleanup(signedIn: string | null): Promise<"none" | "done" | "kept"> {
  return serial(async () => {
    const job = readCleanup();
    if (!job) return "none";
    let sub: DeviceSub | null;
    try {
      sub = await lookUp();
    } catch {
      return "kept";
    }
    if (!sub || (job.endpoint !== null && sub.endpoint !== job.endpoint)) {
      writeCleanup(null); // that subscription is already gone
      return "done";
    }
    if (signedIn && signedIn !== job.owner) {
      try {
        if (await bounded("check owner", device.ownedBy(signedIn, sub.endpoint))) {
          writeCleanup(null); // it's the signed-in member's own
          return "done";
        }
      } catch {
        return "kept"; // can't tell: don't touch it
      }
    }
    if (signedIn && signedIn === job.owner) {
      try {
        await bounded("delete row", device.deleteRow(job.owner, sub.endpoint));
      } catch {
        /* unsubscribing still stops delivery */
      }
    }
    try {
      await unsubscribeIfStill(sub.endpoint);
      writeCleanup(null);
      return "done";
    } catch {
      writeCleanup({ owner: job.owner, endpoint: sub.endpoint });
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
  return serial(async () => {
    const sub = await lookUp();
    if (!sub) return false;
    return bounded("check owner", device.ownedBy(userId, sub.endpoint));
  });
}

export class AccountChanged extends Error {
  constructor() {
    super("You've switched account. Try again.");
  }
}

export async function enablePush(userId: string) {
  if (!isPushSupported()) throw new Error("This browser doesn't support push notifications.");
  const fence = fenceFor(userId);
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
  return serial(async () => {
    if (!fence.alive()) throw new AccountChanged();
    if (outstanding > 0) {
      throw new Error("Still finishing the last change on this device. Try again in a moment.");
    }
    const registration = await bounded("register", getRegistration());
    await bounded("service worker ready", navigator.serviceWorker.ready);
    // A subscription here that isn't this member's (someone else used this
    // device) is replaced, never taken over. Unsubscribing kills the old
    // address; the push service rejects it and send-push deletes that row.
    let existing = (await lookUp()) as PushSubscription | null;
    if (existing && !(await bounded("check owner", device.ownedBy(userId, existing.endpoint)))) {
      await unsubscribeIfStill(existing.endpoint);
      existing = null;
    }
    if (!fence.alive()) throw new AccountChanged();
    const subscription =
      existing ??
      (await bounded(
        "subscribe",
        registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: base64UrlToUint8Array(publicKey),
        }),
      ));
    if (!fence.alive()) throw new AccountChanged();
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
    );
    if (saveError) throw saveError;
    const job = readCleanup();
    if (job && job.endpoint !== subscription.endpoint) writeCleanup(null);
  });
}

/** Settings switch off: delete this member's row and unsubscribe. Throws if either fails. */
export function disablePush(userId: string) {
  if (!isPushSupported()) return Promise.resolve();
  return serial(async () => {
    const sub = await lookUp();
    if (!sub) return;
    await bounded("delete row", device.deleteRow(userId, sub.endpoint));
    await unsubscribeIfStill(sub.endpoint);
  });
}
