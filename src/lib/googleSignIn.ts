import { safeRedirect } from "@/lib/authRedirect";

// Where to go after coming back from Google. Kept for this tab only, and only
// ever an internal RevMate path. Its presence also means "a Google sign-in is
// under way", so an error coming back can be explained.
const NEXT_KEY = "revmate:after-google";

export function rememberAfterGoogle(path: string | undefined) {
  try {
    sessionStorage.setItem(NEXT_KEY, safeRedirect(path) ?? "/");
  } catch {
    // Storage blocked: they land on Home instead.
  }
}

/** True while a Google sign-in started from this tab hasn't come back yet. */
export function googleSignInPending(): boolean {
  try {
    return sessionStorage.getItem(NEXT_KEY) !== null;
  } catch {
    return false;
  }
}

/** Reads and forgets the saved path (once). */
export function takeAfterGoogle(): string | undefined {
  try {
    const next = sessionStorage.getItem(NEXT_KEY);
    sessionStorage.removeItem(NEXT_KEY);
    return safeRedirect(next);
  } catch {
    return undefined;
  }
}

export type OAuthReturn =
  | { kind: "tokens"; access_token: string; refresh_token: string }
  | { kind: "error"; message: string }
  | null;

/** Reads what the sign-in service put on the address when it sent them back. */
export function parseOAuthReturn(hash: string, search: string): OAuthReturn {
  const h = new URLSearchParams(hash.replace(/^#/, ""));
  const q = new URLSearchParams(search.replace(/^\?/, ""));
  const access = h.get("access_token") ?? q.get("access_token");
  const refresh = h.get("refresh_token") ?? q.get("refresh_token");
  if (access && refresh) return { kind: "tokens", access_token: access, refresh_token: refresh };
  const error =
    h.get("error_description") ?? q.get("error_description") ?? h.get("error") ?? q.get("error");
  if (error) return { kind: "error", message: error };
  return null;
}

/** Friendly wording for sign-in errors. */
export function googleErrorMessage(message: string | undefined): string {
  const m = message ?? "";
  if (/cancel|access_denied/i.test(m)) return "Google sign-in was cancelled.";
  if (/popup was blocked/i.test(m))
    return "Your browser blocked the Google window. Allow pop-ups and try again.";
  if (/preview mode|new tab/i.test(m))
    return "Open RevMate in its own browser tab to sign in with Google.";
  if (/not enabled|not supported|unsupported provider|provider is not/i.test(m))
    return "Google sign-in isn't switched on yet. Please use your email for now.";
  return "Couldn't sign in with Google. Please try again, or use your email.";
}

/** Shows the friendly message plus the service's own reason, so problems can be reported. */
export function googleErrorToast(raw: string | undefined, where: string) {
  let decoded = raw ?? "no reason given";
  try {
    decoded = decodeURIComponent(decoded);
  } catch {
    // Keep it as it came.
  }
  const detail = decoded.replace(/[\r\n]+/g, " ").slice(0, 160);
  return {
    message: googleErrorMessage(raw),
    description: `Reason (${where}): ${detail}`,
  };
}
