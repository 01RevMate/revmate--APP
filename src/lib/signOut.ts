// One way to sign out, used everywhere (menu, consent screen, account
// deletion). On a shared phone the next person must not see or receive
// anything of the last member's:
//   1. this device stops getting their phone notifications (while they're
//      still signed in, so their own row can be deleted),
//   2. the session ends on this device always, and on the server when it
//      answers in time,
//   3. the account change itself (accountFence → __root) drops cached pages
//      and the departing member's device storage. That also covers sign-outs
//      from another tab and logins that ended on their own.
//
// Facts about the installed auth client (pinned in tests/auth-sdk-behaviour):
//   - signOut() with a network error or 5xx still removes the login here
//     and returns the error;
//   - a server that never answers leaves signOut() (and scope "local", which
//     also calls the server) pending with the login still saved;
//   - the client has no lock, so a stuck call doesn't block others.
import type { QueryClient } from "@tanstack/react-query";
import {
  isAuthApiError,
  isAuthRetryableFetchError,
  isAuthSessionMissingError,
} from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { currentAccount, deviceStore, fenceFor, type Store } from "@/lib/accountFence";
import { stopPushFor, type CleanupResult } from "@/lib/push";

export { PERSONAL_KEYS, personalKeysFor } from "@/lib/accountFence";

const SERVER_TIMEOUT_MS = 5000;
/** Shown on the login page after a sign-out that had to reload. */
export const SIGNED_OUT_NOTE_KEY = "revmate:signed-out-note";

function within<T>(p: Promise<T>, ms: number): Promise<T | "timeout"> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  return Promise.race([
    p,
    new Promise<"timeout">((resolve) => (timer = setTimeout(() => resolve("timeout"), ms))),
  ]).finally(() => clearTimeout(timer));
}

/** Removes the login supabase-js keeps on this device. Never throws. */
export function forgetSavedLogin(
  key: string | undefined = (supabase.auth as unknown as { storageKey?: string }).storageKey,
  s: Store | null = deviceStore(),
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

export type SignOutResult = {
  /** The server confirmed the login ended everywhere it was used. */
  serverConfirmed: boolean;
  /** Whether this device will stop getting this member's notifications. */
  push: CleanupResult["device"];
  /** Nothing was done: someone else is signed in now. */
  skipped?: boolean;
};

type Deps = {
  stopPush?: typeof stopPushFor;
  serverSignOut?: () => Promise<{ error: unknown }>;
  hardReload?: () => void;
  timeoutMs?: number;
};

/**
 * Signs `userId` out. If a different account is signed in by the time this
 * runs (or after any await), it stops and touches nothing of theirs.
 */
export async function signOutEverywhere(
  queryClient: QueryClient | null,
  opts: { userId?: string | null | undefined } = {},
  deps: Deps = {},
): Promise<SignOutResult> {
  const userId = opts.userId ?? currentAccount();
  const fence = fenceFor(userId);
  if (currentAccount() !== userId)
    return { serverConfirmed: false, push: "pending", skipped: true };
  const push = userId ? (await (deps.stopPush ?? stopPushFor)(userId)).device : "none";
  if (!fence.alive()) return { serverConfirmed: false, push, skipped: true };
  // Stop reads for this member now; the account change clears the cache.
  void queryClient?.cancelQueries();
  let serverConfirmed = false;
  let timedOut = false;
  try {
    const r = await within(
      (deps.serverSignOut ?? (() => supabase.auth.signOut()))(),
      deps.timeoutMs ?? SERVER_TIMEOUT_MS,
    );
    timedOut = r === "timeout";
    serverConfirmed = r !== "timeout" && !r.error;
  } catch {
    serverConfirmed = false;
  }
  if (timedOut && fence.alive()) {
    // Still saved here (the call is pending). Remove it and start over
    // signed out; the note explains on the login page.
    forgetSavedLogin();
    try {
      sessionStorage.setItem(SIGNED_OUT_NOTE_KEY, push === "pending" ? "push" : "server");
    } catch {
      /* the note is optional */
    }
    (deps.hardReload ?? (() => window.location.replace("/login")))();
  }
  return { serverConfirmed, push };
}

/** What to tell the member after signing out, or null when everything was confirmed. */
export function signOutMessage(r: Pick<SignOutResult, "serverConfirmed" | "push">): string | null {
  if (r.push === "pending")
    return "Signed out. This device may still show your notifications until it's back online.";
  if (!r.serverConfirmed)
    return "Signed out on this device. We couldn't reach RevMate to end the login everywhere.";
  return null;
}

/**
 * After a request was refused as "not logged in" (401): ask the auth server
 * about the login this tab holds, without refreshing it (getUser() uses the
 * current token). Only an answer that says the login is over signs out, and
 * only if the same member is still signed in. Network problems, 5xx and
 * anything unclear never sign anyone out. Answers that arrive after the
 * account changed do nothing ("stale").
 */
export async function checkLoginAfterRejection(
  queryClient: QueryClient | null,
  userId: string | null,
  deps: {
    getUser?: () => Promise<{ data: { user: { id: string } | null }; error: unknown }>;
    signOut?: typeof signOutEverywhere;
    timeoutMs?: number;
  } = {},
): Promise<"valid" | "expired" | "unknown" | "stale"> {
  const fence = fenceFor(userId);
  if (!userId || !fence.alive()) return "stale";
  let r: Awaited<ReturnType<NonNullable<typeof deps.getUser>>> | "timeout";
  try {
    r = await within(
      (deps.getUser ?? (() => supabase.auth.getUser()))(),
      deps.timeoutMs ?? SERVER_TIMEOUT_MS,
    );
  } catch {
    return fence.alive() ? "unknown" : "stale";
  }
  // The SDK itself signs out on "session not found", which moves the fence:
  // that is this member's login ending, so report it as expired.
  if (r !== "timeout" && r.error && isAuthSessionMissingError(r.error) && currentAccount() === null)
    return "expired";
  if (!fence.alive()) return "stale";
  if (r === "timeout") return "unknown";
  if (!r.error && r.data.user) return r.data.user.id === userId ? "valid" : "stale";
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
