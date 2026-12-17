/**
 * Password checks shown while someone types, so sign-up never rejects a
 * password at the very last step.
 */

export function passwordProblems(password: string): string | null {
  if (password.length < 8) return "Use at least 8 characters.";
  if (password.length > 72) return "Use 72 characters or fewer.";
  if (/^(.)\1+$/.test(password)) return "Don't use one repeated character.";
  if (/^(password|12345678|qwerty|revmate|letmein|iloveyou)/i.test(password))
    return "That password is too easy to guess.";
  return null;
}

/** Good to go: no problems and both boxes match. */
export function passwordsReady(password: string, confirm: string): boolean {
  return !passwordProblems(password) && password === confirm;
}

export const BREACHED_MESSAGE =
  "This password has shown up in a data leak elsewhere, so it isn't safe. Try a different one.";

/**
 * Has this password appeared in a known data leak? Uses the free Pwned
 * Passwords range check: only the first 5 characters of the password's SHA-1
 * hash leave the phone, never the password. The same check the sign-up server
 * can apply, done early. Returns null if it couldn't check (offline etc), so
 * nobody gets stuck.
 */
export async function passwordSeenInLeak(password: string): Promise<boolean | null> {
  try {
    const bytes = await crypto.subtle.digest("SHA-1", new TextEncoder().encode(password));
    const hash = [...new Uint8Array(bytes)]
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("")
      .toUpperCase();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4000);
    const res = await fetch(`https://api.pwnedpasswords.com/range/${hash.slice(0, 5)}`, {
      headers: { "Add-Padding": "true" },
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) return null;
    return leakListHas(await res.text(), hash.slice(5));
  } catch {
    return null;
  }
}

/** Pure helper: does a Pwned Passwords range response list this hash suffix? */
export function leakListHas(body: string, suffix: string): boolean {
  return body.split("\n").some((line) => {
    const [rest, count] = line.trim().split(":");
    return rest?.toUpperCase() === suffix && Number(count) > 0;
  });
}

/** Turn the sign-up server's password errors into plain English. */
export function friendlyPasswordError(message: string): string | null {
  if (/different from the old password|same.*password/i.test(message))
    return "Your new password needs to be different from your current one.";
  if (/pwned|leak|known to be weak|easy to guess/i.test(message)) return BREACHED_MESSAGE;
  if (/password should (contain|be)|weak.?password/i.test(message))
    return message.replace(/^Password should/i, "Your password needs to");
  return null;
}
