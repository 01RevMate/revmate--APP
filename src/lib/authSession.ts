// The login this device holds, handled without SDK calls whose late result
// could destroy someone else's login.
//
// Facts about the installed auth client (pinned in tests/auth-sdk-behaviour):
//   - it keeps no login in memory; the stored session (shared by every tab)
//     is the only copy;
//   - getUser() answering "session not found" and signOut() (any scope,
//     success or error) end by removing WHATEVER login is stored when the
//     answer arrives. If B signed in meanwhile (this tab or another), B is
//     removed. So neither is used for sign-out or the 401 check.
//
// Instead: read the login once (`readLogin`), check or revoke it with
// requests bound to its own token that never touch storage (`verifyLogin`,
// `revokeOnServer`), and remove it only if the stored login is still that
// same login (`forgetLoginIfSame`), then confirm it's gone. "Same login"
// means the same member and the same server session (session_id), so a
// token refresh still counts and a fresh sign-in (even by the same member)
// doesn't.
import { supabase } from "@/integrations/supabase/client";

type StorageLike = {
  getItem: (k: string) => string | null | Promise<string | null>;
  setItem: (k: string, v: string) => void | Promise<void>;
  removeItem: (k: string) => void | Promise<void>;
};
/** The parts of the auth client this needs (all present in auth-js 2.116.0). */
export type AuthLike = {
  storage: StorageLike;
  storageKey: string;
  url: string;
  headers: Record<string, string>;
  fetch: typeof fetch;
  _notifyAllSubscribers?: (event: string, session: null, broadcast?: boolean) => Promise<void>;
};
export const appAuth = () => supabase.auth as unknown as AuthLike;

export type Login = {
  uid: string;
  sid: string | null;
  refresh: string;
  access: string;
  expiresAt: number | null;
};

function claims(jwt: string): Record<string, unknown> | null {
  try {
    const part = jwt.split(".")[1] ?? "";
    const b64 = part.replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(atob(b64 + "=".repeat((4 - (b64.length % 4)) % 4))) as Record<
      string,
      unknown
    >;
  } catch {
    return null;
  }
}

export function loginFrom(raw: unknown): Login | null {
  const s = (typeof raw === "string" ? safeParse(raw) : raw) as {
    access_token?: unknown;
    refresh_token?: unknown;
    expires_at?: unknown;
    user?: { id?: unknown };
  } | null;
  if (!s || typeof s.access_token !== "string" || typeof s.refresh_token !== "string") return null;
  const c = claims(s.access_token);
  const uid =
    typeof s.user?.id === "string" ? s.user.id : typeof c?.["sub"] === "string" ? c["sub"] : null;
  if (!uid) return null;
  return {
    uid,
    sid: typeof c?.["session_id"] === "string" ? c["session_id"] : null,
    refresh: s.refresh_token,
    access: s.access_token,
    expiresAt: typeof s.expires_at === "number" ? s.expires_at : null,
  };
}
function safeParse(v: string): unknown {
  try {
    return JSON.parse(v);
  } catch {
    return null;
  }
}

/** Same member and same server session (a refreshed token still matches). */
export function sameLogin(a: Login, b: Login): boolean {
  if (a.uid !== b.uid) return false;
  if (a.sid && b.sid) return a.sid === b.sid;
  return a.refresh === b.refresh;
}

export type Read = { ok: true; login: Login | null } | { ok: false };
export async function readLogin(auth: AuthLike = appAuth()): Promise<Read> {
  try {
    const raw = await auth.storage.getItem(auth.storageKey);
    return { ok: true, login: raw == null ? null : loginFrom(raw) };
  } catch {
    return { ok: false };
  }
}

function within<T>(p: Promise<T>, ms: number): Promise<T | "timeout"> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  return Promise.race([
    p,
    new Promise<"timeout">((r) => (timer = setTimeout(() => r("timeout"), ms))),
  ]).finally(() => clearTimeout(timer));
}

function bound(login: Login, auth: AuthLike, path: string, method: string, ms: number) {
  const ctl = new AbortController();
  const req = auth
    .fetch(`${auth.url}${path}`, {
      method,
      headers: { ...auth.headers, Authorization: `Bearer ${login.access}` },
      signal: ctl.signal,
    })
    .then(async (res) => {
      let code: string | null = null;
      try {
        const body = (await res.json()) as { error_code?: unknown; code?: unknown };
        code = typeof body.error_code === "string" ? body.error_code : null;
      } catch {
        /* no body */
      }
      return { status: res.status, code };
    });
  return within(req, ms).finally(() => ctl.abort());
}

/** Error codes that mean the session itself is over (not just this token). */
const ENDED_CODES = new Set(["session_not_found", "user_not_found", "user_banned"]);

/**
 * Asks the auth server about this exact login (its own token, no refresh,
 * no storage change). "ended" only for an explicit "session/user gone" code;
 * an expired or rejected token (bad_jwt), network problems, 5xx, slow
 * answers or a token that's already expired here are "unknown" (only a
 * refresh could tell, and an old token of a refreshed session must never
 * end the newer one).
 */
export async function verifyLogin(
  login: Login,
  auth: AuthLike = appAuth(),
  ms = 5000,
): Promise<"valid" | "ended" | "unknown"> {
  if (login.expiresAt !== null && login.expiresAt * 1000 < Date.now() + 10_000) return "unknown";
  try {
    const r = await bound(login, auth, "/user", "GET", ms);
    if (r === "timeout") return "unknown";
    if (r.status === 200) return "valid";
    if ([401, 403, 404].includes(r.status) && r.code && ENDED_CODES.has(r.code)) return "ended";
    return "unknown";
  } catch {
    return "unknown";
  }
}

/** Ends this one session on the server (scope local: other logins of the same member stay). Never touches storage. */
export async function revokeOnServer(
  login: Login,
  auth: AuthLike = appAuth(),
  ms = 5000,
): Promise<"confirmed" | "failed" | "timeout"> {
  try {
    const r = await bound(login, auth, "/logout?scope=local", "POST", ms);
    if (r === "timeout") return "timeout";
    if (r.status < 300) return "confirmed";
    // Already gone on the server only if it says so; an expired token isn't proof.
    return r.code && ENDED_CODES.has(r.code) ? "confirmed" : "failed";
  } catch {
    return "failed";
  }
}

const isThenable = (v: unknown): v is PromiseLike<unknown> =>
  !!v && typeof (v as { then?: unknown }).then === "function";
const quiet = (v: unknown) => {
  if (isThenable(v)) void Promise.resolve(v).catch(() => {});
};
function userIdOf(raw: string): string | null {
  const v = safeParse(raw) as { id?: unknown; user?: { id?: unknown } } | null;
  const id = v?.user?.id ?? v?.id;
  return typeof id === "string" ? id : null;
}

/**
 * Removes the stored login only if it is still `login`, as ONE synchronous
 * step: the comparison and the removals run with no await in between, so
 * nothing else in this tab (and no other tab's write, as this tab sees
 * storage) can land between them. Needs a synchronous storage adapter (the
 * live site gives the SDK plain localStorage); with an asynchronous one
 * (the Lovable editor's preview broker) it can't be made atomic, so it
 * fails closed ("blocked") without touching anything.
 *   gone: nothing stored any more.  other: a different (or fresh) login is
 *   stored; untouched.  blocked: couldn't do it safely, or it didn't stick.
 * The PKCE code verifier is left alone: it isn't a login and may belong to
 * someone mid sign-in in another tab.
 */
export function forgetLoginIfSame(
  login: Login,
  auth: AuthLike = appAuth(),
): "gone" | "other" | "blocked" {
  const s = auth.storage;
  try {
    const raw = s.getItem(auth.storageKey);
    if (isThenable(raw)) {
      quiet(raw);
      return "blocked";
    }
    if (raw == null) return "gone";
    const now = loginFrom(raw);
    if (!now || !sameLogin(login, now)) return "other";
    const removed = s.removeItem(auth.storageKey);
    const userKey = `${auth.storageKey}-user`;
    const u = s.getItem(userKey);
    if (typeof u === "string" && userIdOf(u) === login.uid) quiet(s.removeItem(userKey));
    else quiet(u);
    if (isThenable(removed)) {
      quiet(removed);
      return "blocked";
    }
    const after = s.getItem(auth.storageKey);
    if (isThenable(after)) {
      quiet(after);
      return "blocked";
    }
    if (after == null) return "gone";
    const still = loginFrom(after);
    return still && !sameLogin(login, still) ? "other" : "blocked";
  } catch {
    return "blocked";
  }
}

/**
 * Who is stored right now, read synchronously. undefined when it can't be
 * told synchronously (asynchronous adapter, storage error): callers must
 * treat that as "unknown" and not do anything destructive.
 */
export function storedUidNow(auth?: AuthLike): string | null | undefined {
  try {
    const a = auth ?? appAuth();
    const raw = a.storage.getItem(a.storageKey);
    if (isThenable(raw)) {
      quiet(raw);
      return undefined;
    }
    return raw == null ? null : (loginFrom(raw)?.uid ?? undefined);
  } catch {
    return undefined;
  }
}

// Telling tabs the login ended. Not through the SDK's own broadcast: a tab
// that receives a late SIGNED_OUT after B signed in would drop B. Instead
// this tab is told directly, and other tabs get a message they check
// against what's actually stored before acting.
export const SIGNED_OUT_CHANNEL = "revmate:signed-out";

/**
 * Tells this tab's listeners the login ended, only if nothing is stored now
 * (checked in the same step), then lets other tabs know. False if it
 * couldn't (a login is stored again, unknown storage, or no notifier).
 */
export async function announceSignedOut(uid: string, auth: AuthLike = appAuth()): Promise<boolean> {
  if (typeof auth._notifyAllSubscribers !== "function") return false;
  if (storedUidNow(auth) !== null) return false;
  try {
    await auth._notifyAllSubscribers("SIGNED_OUT", null, false);
  } catch {
    return false;
  }
  try {
    if (typeof BroadcastChannel !== "undefined") {
      const ch = new BroadcastChannel(SIGNED_OUT_CHANNEL);
      ch.postMessage({ uid });
      ch.close();
    }
  } catch {
    /* other tabs catch up on their next auth event or reload */
  }
  return true;
}

/**
 * Another tab says `uid` signed out. Act only if this tab still thinks it's
 * `uid` AND nothing is stored now; a newer login (B, or `uid` afresh) is
 * left alone.
 */
export async function onSignedOutMessage(
  uid: unknown,
  thisTab: () => string | null,
  auth: AuthLike = appAuth(),
): Promise<boolean> {
  if (typeof uid !== "string" || thisTab() !== uid) return false;
  if (storedUidNow(auth) !== null) return false;
  if (typeof auth._notifyAllSubscribers !== "function") return false;
  await auth._notifyAllSubscribers("SIGNED_OUT", null, false);
  return true;
}

// ---- Cross-tab coordination for the saved login ---------------------------
// localStorage can't compare-and-remove across tabs: each tab sees other
// tabs' writes a moment later. So the app's own sign-ins and sign-out's
// removal take one Web Lock, and the removal waits a moment for writes
// from other tabs to arrive before comparing. (The SDK takes no locks;
// token refreshes are the same session, which the comparison allows.)
export const AUTH_LOCK = "revmate:auth-storage";
type Locks = {
  request: (
    name: string,
    opts: { signal?: AbortSignal },
    cb: () => Promise<unknown>,
  ) => Promise<unknown>;
};
/** Swappable for tests. */
export const authLocks: { get: () => Locks | null } = {
  get: () =>
    typeof navigator !== "undefined" && "locks" in navigator
      ? (navigator.locks as unknown as Locks)
      : null,
};
export class NoAuthLock extends Error {}

/**
 * Runs `fn` holding the login lock (all tabs). With `required`, a browser
 * without Web Locks (or a lock that can't be had in `waitMs`) throws
 * NoAuthLock instead of running unprotected.
 */
export function withAuthLock<T>(
  fn: () => Promise<T>,
  opts: { required?: boolean; waitMs?: number } = {},
): Promise<T> {
  const locks = authLocks.get();
  if (!locks) return opts.required ? Promise.reject(new NoAuthLock()) : fn();
  return new Promise<T>((resolve, reject) => {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), opts.waitMs ?? 10_000);
    locks
      .request(AUTH_LOCK, { signal: ctl.signal }, async () => {
        clearTimeout(timer);
        try {
          resolve(await fn());
        } catch (e) {
          reject(e);
        }
      })
      .catch((e: unknown) => {
        clearTimeout(timer);
        if ((e as { name?: string })?.name !== "AbortError") return reject(e);
        if (opts.required) reject(new NoAuthLock());
        else fn().then(resolve, reject); // a sign-in still goes ahead
      });
  });
}
