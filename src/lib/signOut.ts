// One way to sign out, used everywhere (menu, consent screen, account
// deletion). On a shared phone the next person must not see or receive
// anything of the last member's, and a late answer about the last member
// must never sign the next one out.
//
// The SDK's own signOut() and getUser() are NOT used here: both finish by
// removing whatever login is stored when their answer arrives, which can be
// a newer login (B, or the same member signing in afresh) made meanwhile in
// this tab or another (pinned in tests/auth-sdk-behaviour). Instead:
//   1. read the exact login being signed out (member + server session),
//   2. stop this device's notifications for that member (time-limited),
//   3. end that one session on the server with its own token (time-limited,
//      never touches storage; scope "local", so a fresh login of the same
//      member elsewhere is untouched),
//   4. remove the stored login only if it is still that same one, and check
//      it's really gone; if storage won't let go, say so and don't pretend,
//   5. announce SIGNED_OUT (this tab and other tabs), which moves the
//      account fence: caches and the departing member's device storage go.
import type { QueryClient } from "@tanstack/react-query";
import { currentAccount, fenceFor } from "@/lib/accountFence";
import {
  announceSignedOut,
  appAuth,
  forgetLoginIfSame,
  readLogin,
  revokeOnServer,
  sameLogin,
  verifyLogin,
  type AuthLike,
  type Login,
} from "@/lib/authSession";
import { stopPushFor, type CleanupResult } from "@/lib/push";

export { PERSONAL_KEYS, personalKeysFor } from "@/lib/accountFence";

const SERVER_TIMEOUT_MS = 5000;
const PUSH_TOTAL_MS = 9000;

function within<T>(p: Promise<T>, ms: number): Promise<T | "timeout"> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  return Promise.race([
    p,
    new Promise<"timeout">((resolve) => (timer = setTimeout(() => resolve("timeout"), ms))),
  ]).finally(() => clearTimeout(timer));
}

export type SignOutResult = {
  /**
   * signed-out: the login is confirmed gone from this device.
   * skipped: someone else (or a fresh login) is signed in now; nothing done for them.
   * blocked: this device's storage wouldn't confirm the login is gone; still signed in.
   */
  state: "signed-out" | "skipped" | "blocked";
  /** The server confirmed this session ended. */
  serverConfirmed: boolean;
  push: CleanupResult;
};

const NO_PUSH: CleanupResult = { device: "unchanged", row: "skipped", retry: false };
const PUSH_UNKNOWN: CleanupResult = { device: "pending", row: "skipped", retry: false };

type Deps = {
  stopPush?: typeof stopPushFor;
  auth?: AuthLike;
  timeoutMs?: number;
  pushTimeoutMs?: number;
};

/**
 * Signs `userId` out of this device. If a different login is stored by the
 * time this runs (or after any await), it stops and touches nothing of theirs.
 */
export async function signOutEverywhere(
  queryClient: QueryClient | null,
  opts: { userId?: string | null | undefined } = {},
  deps: Deps = {},
): Promise<SignOutResult> {
  const auth = deps.auth ?? appAuth();
  const userId = opts.userId ?? currentAccount();
  const skipped = (push = NO_PUSH): SignOutResult => ({
    state: "skipped",
    serverConfirmed: false,
    push,
  });
  if (!userId || currentAccount() !== userId) return skipped();
  const first = await readLogin(auth);
  if (!first.ok) return { state: "blocked", serverConfirmed: false, push: NO_PUSH };
  if (!first.login) {
    // Already gone from storage (another tab) but this tab hasn't heard yet.
    if (currentAccount() === userId) await announceSignedOut(auth);
    return skipped();
  }
  const login: Login = first.login;
  if (login.uid !== userId) return skipped();
  const fence = fenceFor(userId);
  const still = async () => {
    if (!fence.alive()) return false;
    const now = await readLogin(auth);
    return now.ok && !!now.login && sameLogin(login, now.login);
  };

  const run = (deps.stopPush ?? stopPushFor)(userId, fence).catch(() => PUSH_UNKNOWN);
  const p = await within(run, deps.pushTimeoutMs ?? PUSH_TOTAL_MS);
  const push = p === "timeout" ? PUSH_UNKNOWN : p;
  if (push.device === "unchanged" || !(await still())) return skipped(push);

  // Stop reads for this member now; the account change clears the cache.
  void queryClient?.cancelQueries();
  const server = await revokeOnServer(login, auth, deps.timeoutMs ?? SERVER_TIMEOUT_MS);
  const serverConfirmed = server === "confirmed";

  const gone = await forgetLoginIfSame(login, auth);
  if (gone === "other") return skipped(push);
  if (gone === "blocked") return { state: "blocked", serverConfirmed, push };
  // Only announce if nobody has signed in since (the stored login is still empty).
  const after = await readLogin(auth);
  if (after.ok && !after.login && currentAccount() === userId) await announceSignedOut(auth);
  return { state: "signed-out", serverConfirmed, push };
}

/** What to tell the member after a sign-out; null when everything was confirmed. */
export function signOutMessage(r: SignOutResult): string | null {
  if (r.state === "skipped") return null;
  if (r.state === "blocked")
    return "We couldn't sign you out on this device. Close RevMate, open it again and try once more.";
  if (r.push.device === "pending")
    return r.push.retry
      ? "Signed out. This device may still show your notifications for a while. RevMate will try to stop them next time it opens."
      : "Signed out. This device may still show your notifications. To be sure, turn off notifications for RevMate in this browser's settings.";
  if (!r.serverConfirmed)
    return "Signed out on this device. We couldn't reach RevMate to end the login on the server.";
  return null;
}

/**
 * After a request was refused as "not logged in" (401): ask the auth server
 * about the exact login this tab holds, with its own token (no refresh, no
 * storage change). Only an answer that says that login is over signs out,
 * and only that login. Network problems, 5xx and anything unclear never sign
 * anyone out. Answers that arrive after the login changed do nothing.
 */
export async function checkLoginAfterRejection(
  queryClient: QueryClient | null,
  userId: string | null,
  deps: { auth?: AuthLike; signOut?: typeof signOutEverywhere; timeoutMs?: number } = {},
): Promise<"valid" | "expired" | "unknown" | "stale"> {
  const auth = deps.auth ?? appAuth();
  const fence = fenceFor(userId);
  if (!userId || !fence.alive()) return "stale";
  const r = await readLogin(auth);
  if (!fence.alive()) return "stale";
  if (!r.ok) return "unknown";
  if (!r.login || r.login.uid !== userId) return "stale";
  const login = r.login;
  const answer = await verifyLogin(login, auth, deps.timeoutMs ?? SERVER_TIMEOUT_MS);
  const now = await readLogin(auth);
  if (!fence.alive() || !now.ok || !now.login || !sameLogin(login, now.login)) return "stale";
  if (answer !== "ended") return answer;
  const out = await (deps.signOut ?? signOutEverywhere)(queryClient, { userId }, { auth });
  if (out.state === "signed-out") return "expired";
  return out.state === "skipped" ? "stale" : "unknown";
}
