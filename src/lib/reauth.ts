/**
 * "Confirm it's you" before deleting an account.
 *
 * The server (public.delete_my_account, SQL 0115) refuses unless the session
 * was started by a real sign-in in the last 15 minutes, read from the token's
 * signed `amr` record. These helpers let the app show the right step first:
 * members with a password type it (a fresh sign-in); Google-only members
 * confirm with Google again. The server check is what actually protects the
 * account; this file only decides what to show.
 */
import type { User } from "@supabase/supabase-js";

export const REAUTH_MAX_AGE_S = 15 * 60;
/** The app asks again a minute early so a slow tap doesn't hit the server limit. */
const UI_MAX_AGE_S = REAUTH_MAX_AGE_S - 60;
const MARK_KEY = "revmate:delete-reauth";
/**
 * Sign-in methods that count as "confirmed it's you": only the ones RevMate
 * offers (password, Google = "oauth"). Must match private.signed_in_recently
 * in SQL 0115. Anything else, including refreshes, links and method names we
 * don't know, fails closed.
 */
export const FRESH_SIGN_IN_METHODS: readonly string[] = ["password", "oauth"];

/** Reads the token's claims in memory only; the token is never stored, logged or sent anywhere. */
function claimsOf(accessToken: string): { sub?: unknown; amr?: unknown } | null {
  try {
    const part = accessToken.split(".")[1] ?? "";
    const b64 = part.replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(atob(b64.padEnd(b64.length + ((4 - (b64.length % 4)) % 4), "="))) as {
      sub?: unknown;
      amr?: unknown;
    };
  } catch {
    return null;
  }
}

/** The user id the token was issued to, or null. */
export function tokenSubject(accessToken: string | null | undefined): string | null {
  const sub = accessToken ? claimsOf(accessToken)?.sub : null;
  return typeof sub === "string" && sub ? sub : null;
}

/** True if the member has an email + password sign-in. */
export function hasPassword(user: Pick<User, "app_metadata" | "identities"> | null): boolean {
  if (!user) return false;
  const providers = user.app_metadata?.["providers"];
  if (Array.isArray(providers)) return providers.includes("email");
  if (user.identities?.some((i) => i.provider === "email")) return true;
  return user.app_metadata?.["provider"] === "email";
}

/** When this session's most recent real sign-in happened (seconds), from the token's amr. */
export function lastSignInSeconds(accessToken: string | null | undefined): number | null {
  if (!accessToken) return null;
  const claims = claimsOf(accessToken);
  if (!claims || !Array.isArray(claims.amr)) return null;
  let latest: number | null = null;
  for (const a of claims.amr as { method?: unknown; timestamp?: unknown }[]) {
    if (typeof a?.method !== "string" || !FRESH_SIGN_IN_METHODS.includes(a.method)) continue;
    if (typeof a.timestamp !== "number" || !Number.isFinite(a.timestamp)) continue;
    latest = latest === null ? a.timestamp : Math.max(latest, a.timestamp);
  }
  return latest;
}

export function signedInRecently(accessToken: string | null | undefined, nowMs = Date.now()) {
  const t = lastSignInSeconds(accessToken);
  if (t === null) return false;
  const nowS = nowMs / 1000;
  return t <= nowS + 60 && nowS - t <= UI_MAX_AGE_S;
}

/** Remembers who asked to confirm with Google (this tab only, 15 minutes). */
export function markDeleteReauth(userId: string, nowMs = Date.now()) {
  try {
    sessionStorage.setItem(
      MARK_KEY,
      JSON.stringify({ uid: userId, exp: nowMs + REAUTH_MAX_AGE_S * 1000 }),
    );
  } catch {
    // Without storage they'll just need to open Delete again after confirming.
  }
}

/** Who asked to confirm, if it was in the last 15 minutes in this tab (read once). */
export function takeDeleteReauth(nowMs = Date.now()): string | null {
  try {
    const raw = sessionStorage.getItem(MARK_KEY);
    sessionStorage.removeItem(MARK_KEY);
    const v = raw ? (JSON.parse(raw) as { uid?: unknown; exp?: unknown }) : null;
    return v && typeof v.uid === "string" && typeof v.exp === "number" && v.exp >= nowMs
      ? v.uid
      : null;
  } catch {
    return null;
  }
}

export function isReauthError(message: string | undefined): boolean {
  return /REAUTH_REQUIRED/.test(message ?? "");
}

export function isIdentityError(message: string | undefined): boolean {
  return /IDENTITY_MISMATCH/.test(message ?? "");
}

/**
 * Same account, checked right before the delete: the id the member opened
 * Delete with, the id inside the current token, and the id the auth server
 * confirms for that token must all be the same. Returns null when they match,
 * else a refusal message (nothing is deleted).
 */
export function identityProblem(
  expectedUserId: string,
  tokenUserId: string | null,
  serverUserId: string | null,
): string | null {
  if (!expectedUserId || tokenUserId !== expectedUserId || serverUserId !== expectedUserId)
    return "IDENTITY_MISMATCH: You're signed in to a different account, so nothing was deleted.";
  return null;
}
