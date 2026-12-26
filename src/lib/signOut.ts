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
  withAuthLock,
  type AuthLike,
  type Login,
} from "@/lib/authSession";
import { stopPushFor, type CleanupResult } from "@/lib/push";

export { PERSONAL_KEYS, personalKeysFor } from "@/lib/accountFence";

const SERVER_TIMEOUT_MS = 5000;
const PUSH_TOTAL_MS = 9000;
const SETTLE_MS = 60;

function within<T>(p: Promise<T>, ms: number): Promise<T | "timeout"> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  return Promise.race([
    p,
    new Promise<"timeout">((resolve) => (timer = setTimeout(() => resolve("timeout"), ms))),
  ]).finally(() => clearTimeout(timer));
}

export type SignOutResult = {
  /**
   * signed-out: this login is confirmed gone from this device, nothing newer
   *   is stored, and this page was told.
   * skipped: someone else (or a fresh login) is signed in now; nothing done
   *   for them, nothing to say or navigate.
   * blocked: the login couldn't be removed safely (storage error, or an
   *   asynchronous storage adapter where removal can't be atomic); still signed in.
   * unknown: the login was removed but this page couldn't be told; reload.
   */
  state: "signed-out" | "skipped" | "blocked" | "unknown";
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
 * Signs `userId` out of this device. With `expect`, only that exact login
 * (member + session) is signed out; if anything else is stored by the time
 * this runs (or after any await), it stops and touches nothing of theirs.
 */
export async function signOutEverywhere(
  queryClient: QueryClient | null,
  opts: { userId?: string | null | undefined; expect?: Login } = {},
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
    if (currentAccount() === userId) await announceSignedOut(userId, auth);
    return skipped();
  }
  const login: Login = first.login;
  if (login.uid !== userId) return skipped();
  if (opts.expect && !sameLogin(opts.expect, login)) return skipped();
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
  if (!fence.alive()) return skipped(push);

  // Under the login lock (all tabs), after letting other tabs' writes
  // arrive: one synchronous compare-and-remove, no await between the check
  // and the removal. No lock available → don't risk it.
  const gone = await withAuthLock(
    async () => {
      await new Promise((r) => setTimeout(r, SETTLE_MS));
      if (!fence.alive()) return "other" as const;
      return forgetLoginIfSame(login, auth);
    },
    { required: true, waitMs: 3000 },
  ).catch(() => "blocked" as const);
  if (gone === "other") return skipped(push);
  if (gone === "blocked") return { state: "blocked", serverConfirmed, push };
  // Tell this page (only if nothing is stored again) and other tabs.
  const told = currentAccount() === userId ? await announceSignedOut(userId, auth) : false;
  // Whatever happened meanwhile: a newer login stored now means it isn't ours to report.
  const after = await readLogin(auth);
  if (after.ok && after.login) return skipped(push);
  if (!after.ok || !told) return { state: "unknown", serverConfirmed, push };
  return { state: "signed-out", serverConfirmed, push };
}

/** What to tell the member after a sign-out; null when everything was confirmed. */
export function signOutMessage(r: SignOutResult): string | null {
  if (r.state === "skipped") return null;
  if (r.state === "blocked")
    return "We couldn't sign you out on this device. Close RevMate, open it again and try once more.";
  if (r.state === "unknown")
    return "You may not be fully signed out on this page. Close RevMate and open it again to check.";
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
 * storage change). Only an explicit "session gone" answer signs out, and
 * only that exact login (passed through as `expect`). If the stored tokens
 * were refreshed meanwhile (same session), the newer token is checked
 * instead; network problems, 5xx and anything unclear never sign anyone out.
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
  let login = r.login;
  for (let attempt = 0; ; attempt++) {
    const answer = await verifyLogin(login, auth, deps.timeoutMs ?? SERVER_TIMEOUT_MS);
    const now = await readLogin(auth);
    if (!fence.alive() || !now.ok || !now.login || !sameLogin(login, now.login)) return "stale";
    if (now.login.access !== login.access) {
      // Refreshed meanwhile: the answer was about an older token. Ask once more.
      if (attempt > 0) return "unknown";
      login = now.login;
      continue;
    }
    if (answer !== "ended") return answer;
    break;
  }
  const out = await (deps.signOut ?? signOutEverywhere)(
    queryClient,
    { userId, expect: login },
    { auth },
  );
  if (out.state === "signed-out") return "expired";
  return out.state === "skipped" ? "stale" : "unknown";
}
