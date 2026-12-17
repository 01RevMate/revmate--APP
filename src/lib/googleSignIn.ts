import { safeRedirect } from "@/lib/authRedirect";

// Where to go after coming back from Google. Kept for this tab only, and only
// ever an internal RevMate path.
const NEXT_KEY = "revmate:after-google";

export function rememberAfterGoogle(path: string | undefined) {
  try {
    const next = safeRedirect(path);
    if (next) sessionStorage.setItem(NEXT_KEY, next);
    else sessionStorage.removeItem(NEXT_KEY);
  } catch {
    // Storage blocked: they land on Home instead.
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

/** Friendly wording for broker errors. */
export function googleErrorMessage(message: string | undefined): string {
  const m = message ?? "";
  if (/cancel/i.test(m)) return "Google sign-in was cancelled.";
  if (/popup was blocked/i.test(m))
    return "Your browser blocked the Google window. Allow pop-ups and try again.";
  if (/preview mode|new tab/i.test(m))
    return "Open RevMate in its own browser tab to sign in with Google.";
  return "Couldn't sign in with Google. Please try again, or use your email.";
}
