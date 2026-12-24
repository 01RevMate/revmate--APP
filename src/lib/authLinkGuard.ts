/**
 * Sign-in links guard (login CSRF protection).
 *
 * Supabase signs anyone in from a link that carries sign-in tokens
 * (#access_token=…&refresh_token=…). Left alone, someone could send a member
 * a link with *their own* tokens and quietly put the member into the sender's
 * account. This runs as an inline script in <head>, before the app or Supabase
 * reads the address, and removes the tokens unless the link is one we expect:
 *
 *  - Google: the return address carries `rm_g`, a single-use random code saved
 *    in this tab (sessionStorage) when the member tapped "Continue with
 *    Google". It must match and be under 10 minutes old; it's deleted on first
 *    read, so it can't be reused, and a fresh tab never has one.
 *  - Email links (confirm sign-up, reset password, invite, email change,
 *    magic link): no code can be saved, because they open from the email app.
 *    The token must itself say (its `amr` claim, written and signed by
 *    Supabase) that it was made by that email flow in the last 10 minutes.
 *    A forged claim fails Supabase's own token check, so it can't sign anyone
 *    in. Password resets must also land on /reset-password. If the member is
 *    already signed in as someone else, the link is refused.
 *
 *    Limit: an email link the sender triggered for their *own* account and
 *    sent on within 10 minutes still works. Fully closing that needs
 *    Supabase's code (PKCE) flow; see AGENTS.md.
 *
 * Links with no tokens (including Google cancel/error returns) pass through.
 */

export const GOOGLE_STATE_KEY = "revmate:g-state";
export const REFUSED_KEY = "revmate:auth-link-refused";
export const GOOGLE_STATE_PARAM = "rm_g";
export const STATE_TTL_MS = 10 * 60 * 1000;
export const EMAIL_LINK_MAX_AGE_S = 10 * 60;

export type GoogleState = { v: string; exp: number };

export type GuardInput = {
  path: string;
  search: string;
  hash: string;
  now: number; // ms
  googleState: GoogleState | null; // already read (and deleted) from sessionStorage
  currentUserId: string | null;
};

export type GuardDecision =
  | { action: "none" }
  | { action: "allow"; kind: "google" | "email" }
  | {
      action: "strip";
      reason: "state-missing" | "state-mismatch" | "state-expired" | "unverified" | "other-account";
    };

// Email link `type` → the sign-in methods Supabase records for it. "otp" is
// accepted too because older Supabase versions recorded every email link so.
const EMAIL_AMR: Record<string, string[]> = {
  signup: ["email/signup", "otp"],
  recovery: ["recovery", "otp"],
  invite: ["invite", "otp"],
  magiclink: ["magiclink", "otp"],
  email_change: ["email_change", "otp"],
};

export const TOKEN_PARAMS = [
  "access_token",
  "refresh_token",
  "expires_in",
  "expires_at",
  "token_type",
  "provider_token",
  "provider_refresh_token",
  "type",
];

function params(search: string, hash: string) {
  const q = new URLSearchParams(search.replace(/^\?/, ""));
  const h = new URLSearchParams(hash.replace(/^#/, ""));
  return (k: string) => h.get(k) ?? q.get(k);
}

export function jwtPayload(token: string): Record<string, unknown> | null {
  try {
    const part = token.split(".")[1];
    if (!part) return null;
    const b64 = part.replace(/-/g, "+").replace(/_/g, "/");
    const json = decodeURIComponent(
      Array.from(atob(b64.padEnd(b64.length + ((4 - (b64.length % 4)) % 4), "=")))
        .map((c) => "%" + c.charCodeAt(0).toString(16).padStart(2, "0"))
        .join(""),
    );
    const value: unknown = JSON.parse(json);
    return value && typeof value === "object" ? (value as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

export function decideAuthLink(input: GuardInput): GuardDecision {
  const get = params(input.search, input.hash);
  const access = get("access_token");
  const refresh = get("refresh_token");
  if (!access && !refresh) return { action: "none" };

  const code = new URLSearchParams(input.search.replace(/^\?/, "")).get(GOOGLE_STATE_PARAM);
  if (code !== null) {
    const s = input.googleState;
    if (!s) return { action: "strip", reason: "state-missing" };
    if (s.v.length < 16 || s.v !== code) return { action: "strip", reason: "state-mismatch" };
    if (input.now > s.exp) return { action: "strip", reason: "state-expired" };
    return { action: "allow", kind: "google" };
  }

  const type = get("type") ?? "";
  const methods = EMAIL_AMR[type];
  if (!methods || !access) return { action: "strip", reason: "unverified" };
  if (type === "recovery" && input.path !== "/reset-password")
    return { action: "strip", reason: "unverified" };
  const claims = jwtPayload(access);
  const nowS = input.now / 1000;
  const amr = Array.isArray(claims?.["amr"])
    ? (claims["amr"] as { method?: unknown; timestamp?: unknown }[])
    : [];
  const fresh = amr.some(
    (a) =>
      typeof a?.method === "string" &&
      methods.includes(a.method) &&
      typeof a.timestamp === "number" &&
      a.timestamp <= nowS + 60 &&
      nowS - a.timestamp <= EMAIL_LINK_MAX_AGE_S,
  );
  if (!claims || !fresh || typeof claims["exp"] !== "number" || claims["exp"] <= nowS)
    return { action: "strip", reason: "unverified" };
  if (input.currentUserId && claims["sub"] !== input.currentUserId)
    return { action: "strip", reason: "other-account" };
  return { action: "allow", kind: "email" };
}

/** Removes the given keys from a query or hash string (keeps everything else). */
export function withoutParams(part: string, keys: string[], lead: "?" | "#"): string {
  const p = new URLSearchParams(part.replace(/^[?#]/, ""));
  for (const k of keys) p.delete(k);
  const s = p.toString();
  return s ? lead + s : "";
}

/** Makes a fresh Google state for this tab and returns the code for the return address. */
export function startGoogleState(now = Date.now()): string | null {
  try {
    const bytes = crypto.getRandomValues(new Uint8Array(16));
    const v = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
    sessionStorage.setItem(GOOGLE_STATE_KEY, JSON.stringify({ v, exp: now + STATE_TTL_MS }));
    return v;
  } catch {
    return null;
  }
}

export function clearGoogleState() {
  try {
    sessionStorage.removeItem(GOOGLE_STATE_KEY);
  } catch {
    // ignore
  }
}

/** Reads and forgets why a sign-in link was refused (once). */
export function takeRefusedReason(): string | null {
  try {
    const r = sessionStorage.getItem(REFUSED_KEY);
    sessionStorage.removeItem(REFUSED_KEY);
    return r;
  } catch {
    return null;
  }
}

/**
 * Runs in the browser before anything else: reads this tab's Google state
 * (single use), applies decideAuthLink, and cleans the address.
 */
export function runAuthLinkGuard(win: Window = window) {
  const loc = win.location;
  const hasCode = new URLSearchParams(loc.search).has(GOOGLE_STATE_PARAM);
  const get = params(loc.search, loc.hash);
  if (!hasCode && !get("access_token") && !get("refresh_token")) return;
  let googleState: GoogleState | null = null;
  if (hasCode) {
    try {
      const raw = win.sessionStorage.getItem(GOOGLE_STATE_KEY);
      win.sessionStorage.removeItem(GOOGLE_STATE_KEY); // single use, whatever happens
      const parsed: unknown = raw ? JSON.parse(raw) : null;
      if (
        parsed &&
        typeof (parsed as GoogleState).v === "string" &&
        typeof (parsed as GoogleState).exp === "number"
      )
        googleState = parsed as GoogleState;
    } catch {
      googleState = null;
    }
  }
  let currentUserId: string | null = null;
  try {
    for (let i = 0; i < win.localStorage.length; i++) {
      const k = win.localStorage.key(i) ?? "";
      if (!/^sb-.+-auth-token$/.test(k)) continue;
      const id = (JSON.parse(win.localStorage.getItem(k) ?? "null") as { user?: { id?: string } })
        ?.user?.id;
      if (typeof id === "string") currentUserId = id;
    }
  } catch {
    currentUserId = null;
  }
  const decision = decideAuthLink({
    path: loc.pathname,
    search: loc.search,
    hash: loc.hash,
    now: Date.now(),
    googleState,
    currentUserId,
  });
  const strip = decision.action === "strip";
  const drop = strip ? [...TOKEN_PARAMS, GOOGLE_STATE_PARAM, "state"] : [GOOGLE_STATE_PARAM];
  // `type` also means other things in RevMate links (e.g. ?type=car): only
  // remove it from the query when it's an email-link type.
  const queryType = new URLSearchParams(loc.search).get("type") ?? "";
  const searchDrop = queryType in EMAIL_AMR ? drop : drop.filter((k) => k !== "type");
  const search = withoutParams(loc.search, searchDrop, "?");
  const hash = strip ? withoutParams(loc.hash, drop, "#") : loc.hash;
  win.history.replaceState(win.history.state, "", loc.pathname + search + hash);
  if (decision.action === "strip") {
    try {
      win.sessionStorage.setItem(REFUSED_KEY, decision.reason);
    } catch {
      // ignore
    }
  }
}
