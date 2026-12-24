// One way to sign out, used everywhere (menu, consent screen, account
// deletion). On a shared phone the next person must not see or receive
// anything of the last member's:
//   1. this device stops getting their phone notifications,
//   2. cached pages are dropped from memory,
//   3. personal things kept on this device (advert draft, basket, market
//      area, recently viewed…) are removed,
//   4. the session is ended on the server if it can be reached in time, and
//      always on this device (offline or an expired login can't block it).
import type { QueryClient } from "@tanstack/react-query";
import {
  isAuthApiError,
  isAuthRetryableFetchError,
  isAuthSessionMissingError,
} from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

/** Device storage that belongs to whoever is signed in (not per-account keys). */
export const PERSONAL_KEYS = [
  "revmate:marketPlace", // market search area
  "revmate:marketCompare",
  "revmate:marketRecentlyViewed",
  "revmate:marketLastVisit",
  "revmate-pending-advert", // pasted advert draft
  "revmate-sell-after-add",
  "revmate:basket",
  "revmate:profile-progress-snooze",
] as const;
/** Per-account keys removed for the member who signs out. */
export const personalKeysFor = (userId: string) => [`revmate:business-draft:${userId}`];

/** Set when this device's push subscription couldn't be removed (offline); retried on next start. */
export const PUSH_RETRY_KEY = "revmate:push-unsubscribe-pending";

const SERVER_TIMEOUT_MS = 5000;
const PUSH_TIMEOUT_MS = 4000;

type Store = Pick<Storage, "removeItem" | "setItem" | "getItem">;
const store = (): Store | null => {
  try {
    return typeof localStorage === "undefined" ? null : localStorage;
  } catch {
    return null;
  }
};

function within<T>(p: Promise<T>, ms: number): Promise<T | "timeout"> {
  return Promise.race([
    p,
    new Promise<"timeout">((resolve) => setTimeout(() => resolve("timeout"), ms)),
  ]);
}

/** Removes personal device storage. Never throws. */
export function forgetPersonalStorage(userId: string | null, s: Store | null = store()) {
  if (!s) return;
  for (const k of [...PERSONAL_KEYS, ...(userId ? personalKeysFor(userId) : [])]) {
    try {
      s.removeItem(k);
    } catch {
      // storage unavailable: nothing to remove
    }
  }
}

type PushSub = { endpoint: string; unsubscribe: () => Promise<boolean> };
async function currentPushSubscription(): Promise<PushSub | null> {
  if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return null;
  try {
    const reg = await navigator.serviceWorker.getRegistration("/sw.js");
    return ((await reg?.pushManager.getSubscription()) as PushSub | null) ?? null;
  } catch {
    return null;
  }
}

/**
 * Stops this device's phone notifications for the member signing out.
 * Deletes their row while still signed in (if reachable), then unsubscribes
 * the browser. Once unsubscribed the push service rejects the old address
 * and send-push deletes any row left behind (404/410), so this works offline
 * too. If even that fails it's retried on the next start.
 */
export async function stopPushOnThisDevice(
  deps: {
    getSub?: () => Promise<PushSub | null>;
    deleteRow?: (endpoint: string) => Promise<unknown>;
    s?: Store | null;
    timeoutMs?: number;
  } = {},
): Promise<"none" | "removed" | "pending"> {
  const s = deps.s === undefined ? store() : deps.s;
  const sub = await (deps.getSub ?? currentPushSubscription)();
  if (!sub) {
    try {
      s?.removeItem(PUSH_RETRY_KEY);
    } catch {
      /* ignore */
    }
    return "none";
  }
  const deleteRow =
    deps.deleteRow ??
    ((endpoint: string) =>
      Promise.resolve(supabase.from("push_subscriptions").delete().eq("endpoint", endpoint)));
  try {
    await within(deleteRow(sub.endpoint), deps.timeoutMs ?? PUSH_TIMEOUT_MS);
  } catch {
    // Offline or signed out on the server: unsubscribing below still stops delivery.
  }
  let ok = false;
  try {
    ok = (await within(sub.unsubscribe(), deps.timeoutMs ?? PUSH_TIMEOUT_MS)) === true;
  } catch {
    ok = false;
  }
  try {
    if (ok) s?.removeItem(PUSH_RETRY_KEY);
    else s?.setItem(PUSH_RETRY_KEY, "1");
  } catch {
    /* ignore */
  }
  return ok ? "removed" : "pending";
}

/** On app start: finish a push removal that couldn't complete at sign-out. */
export async function retryPendingPushRemoval(signedInUserId: string | null) {
  const s = store();
  let pending = false;
  try {
    pending = s?.getItem(PUSH_RETRY_KEY) === "1";
  } catch {
    pending = false;
  }
  if (!pending) return;
  // Someone signed in since may have turned notifications on for themselves:
  // only remove a subscription that isn't theirs.
  const sub = await currentPushSubscription();
  if (sub && signedInUserId) {
    try {
      const { data } = await supabase
        .from("push_subscriptions")
        .select("id")
        .eq("endpoint", sub.endpoint)
        .eq("user_id", signedInUserId)
        .maybeSingle();
      if (data) {
        s?.removeItem(PUSH_RETRY_KEY);
        return;
      }
    } catch {
      return; // can't tell; try again next time
    }
  }
  await stopPushOnThisDevice({ deleteRow: async () => undefined });
}

/** Removes the login supabase-js keeps on this device. Never throws. */
export function forgetSavedLogin(
  key: string | undefined = (supabase.auth as unknown as { storageKey?: string }).storageKey,
  s: Store | null = store(),
) {
  if (!key || !s) return;
  for (const k of [key, `${key}-code-verifier`, `${key}-user`]) {
    try {
      s.removeItem(k);
    } catch {
      /* ignore */
    }
  }
}

/**
 * Signs out on this device always, and on the server when reachable.
 * Returns whether the server confirmed it (false = offline/expired/slow).
 */
export async function signOutEverywhere(
  queryClient: QueryClient | null,
  opts: { userId?: string | null | undefined } = {},
): Promise<{ serverConfirmed: boolean }> {
  await stopPushOnThisDevice();
  if (queryClient) {
    await queryClient.cancelQueries();
    queryClient.clear();
  }
  forgetPersonalStorage(opts.userId ?? null);
  let serverConfirmed = false;
  let timedOut = false;
  try {
    // A network error already ends the login on this device (auth-js removes
    // the session); only a server that never answers can hold it open.
    const r = await within(supabase.auth.signOut(), SERVER_TIMEOUT_MS);
    timedOut = r === "timeout";
    serverConfirmed = r !== "timeout" && !r.error;
  } catch {
    serverConfirmed = false;
  }
  queryClient?.clear();
  if (timedOut) {
    // The stuck call holds auth-js's lock, so another sign-out would wait
    // behind it. Remove the saved login and reload: the app starts signed out.
    forgetSavedLogin();
    if (typeof window !== "undefined") window.location.replace("/login");
  }
  return { serverConfirmed };
}

/**
 * After a request was refused as "not logged in" (401), check with the auth
 * server before doing anything: a refresh that works means the login is fine
 * (it was just an old token); a refresh the server rejects means the login
 * really has ended, so sign out properly on this device. Network problems
 * and anything else never sign anyone out.
 */
export async function checkLoginAfterRejection(
  queryClient: QueryClient | null,
  userId: string | null,
  deps: {
    refresh?: () => Promise<{ data: { session: unknown }; error: unknown }>;
    signOut?: typeof signOutEverywhere;
  } = {},
): Promise<"valid" | "expired" | "unknown"> {
  const refresh = deps.refresh ?? (() => supabase.auth.refreshSession());
  let r: Awaited<ReturnType<typeof refresh>> | "timeout";
  try {
    r = await within(refresh(), SERVER_TIMEOUT_MS);
  } catch {
    return "unknown";
  }
  if (r === "timeout") return "unknown";
  if (!r.error && r.data.session) return "valid";
  if (r.error && loginEnded(r.error)) {
    await (deps.signOut ?? signOutEverywhere)(queryClient, { userId });
    return "expired";
  }
  return "unknown";
}

/** The auth server said this login is over (not a network or server fault). */
export function loginEnded(error: unknown): boolean {
  if (isAuthSessionMissingError(error)) return true;
  if (isAuthRetryableFetchError(error) || !isAuthApiError(error)) return false;
  return error.status === 400 || error.status === 401 || error.status === 403;
}
