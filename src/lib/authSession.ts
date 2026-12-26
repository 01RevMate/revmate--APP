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

/**
 * Asks the auth server about this exact login (its own token, no refresh,
 * no storage change). "unknown" for network problems, 5xx, slow answers or
 * a token that's already expired here (only a refresh could tell).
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
    if (r.status === 401 || r.status === 403 || r.status === 404) return "ended";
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
    // 401/403/404: the server already has no such session.
    return r.status < 300 || r.status === 401 || r.status === 403 || r.status === 404
      ? "confirmed"
      : "failed";
  } catch {
    return "failed";
  }
}

/**
 * Removes the stored login only if it is still `login`, then confirms it's
 * gone. "other": someone else (or a fresh sign-in) is stored now, nothing
 * touched. "blocked": storage couldn't be read or the login is still there.
 */
export async function forgetLoginIfSame(
  login: Login,
  auth: AuthLike = appAuth(),
): Promise<"gone" | "other" | "blocked"> {
  const now = await readLogin(auth);
  if (!now.ok) return "blocked";
  if (!now.login) return "gone";
  if (!sameLogin(login, now.login)) return "other";
  for (const k of [
    auth.storageKey,
    `${auth.storageKey}-user`,
    `${auth.storageKey}-code-verifier`,
  ]) {
    try {
      await auth.storage.removeItem(k);
    } catch {
      /* checked below */
    }
  }
  const after = await readLogin(auth);
  if (!after.ok) return "blocked";
  if (!after.login) return "gone";
  return sameLogin(login, after.login) ? "blocked" : "other";
}

/**
 * Tells this tab's listeners and other tabs that the login ended, without
 * the SDK removing anything. Uses the SDK's own notifier (2.116.0, pinned).
 */
export async function announceSignedOut(auth: AuthLike = appAuth()): Promise<boolean> {
  if (typeof auth._notifyAllSubscribers !== "function") return false;
  try {
    await auth._notifyAllSubscribers("SIGNED_OUT", null, true);
    return true;
  } catch {
    return false;
  }
}

/** Synchronous peek at who is stored, when the SDK uses plain localStorage (else undefined). */
export function storedUidNow(auth: AuthLike = appAuth()): string | null | undefined {
  try {
    if (typeof localStorage === "undefined" || auth.storage !== localStorage) return undefined;
    const raw = localStorage.getItem(auth.storageKey);
    return raw == null ? null : (loginFrom(raw)?.uid ?? null);
  } catch {
    return undefined;
  }
}
