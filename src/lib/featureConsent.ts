// Per-feature consent for features that send something to an outside service.
// Nothing is sent until the member has read what goes where and tapped
// "Send" for that feature. The choice is kept on this device, for the
// signed-in member only (another account on the same phone is asked again;
// guests can't use these features), and can be withdrawn in Settings.
// Every outbound AI call rechecks with `mayCall` right before it sends.
//
// Providers named here must match the privacy policy's "Who we share it
// with" list (tests/feature-consent.test.ts checks this).

export type ConsentFeature = "ai-diagnose" | "ai-swap-wording" | "ai-charger-compat";

export const CONSENT_FEATURES: Record<
  ConsentFeature,
  { name: string; sends: string; to: string; provider: string }
> = {
  "ai-diagnose": {
    name: "Ask RevMate AI (Fix a problem)",
    sends: "your answers, your car's make, model, year, fuel and mileage, and anything you type",
    to: "Anthropic, our AI provider",
    provider: "Anthropic",
  },
  "ai-swap-wording": {
    name: "Ask AI to read my swap wording",
    sends:
      "the wording of your swap advert, with phone numbers, emails, @handles and links taken out",
    to: "the Lovable AI gateway, which uses OpenAI",
    provider: "Lovable AI gateway",
  },
  "ai-charger-compat": {
    name: "AI charger compatibility check",
    sends:
      "your car's details and the chosen host's charger type, power and fit (never the host's own notes)",
    to: "the Lovable AI gateway, which uses OpenAI",
    provider: "Lovable AI gateway",
  },
};

/** Bump to ask everyone again if what a feature sends changes. */
export const CONSENT_VERSION = "1";
const PREFIX = "revmate:consent:";
const KEY = (f: ConsentFeature, userId: string) => `${PREFIX}${userId}:${f}`;
// Uuid-ish ids only, so one account's key can never be built from another's.
const validUser = (u: string | null | undefined): u is string =>
  typeof u === "string" && /^[0-9a-f-]{8,64}$/i.test(u);

type Store = Pick<Storage, "getItem" | "setItem" | "removeItem">;
const store = (): Store | null => {
  try {
    return typeof localStorage === "undefined" ? null : localStorage;
  } catch {
    return null;
  }
};

/** Saved consent for this member on this device (no member = never). */
export function hasConsent(
  f: ConsentFeature,
  userId: string | null | undefined,
  s: Store | null = store(),
): boolean {
  if (!validUser(userId)) return false;
  if (turnedOff.has(KEY(f, userId))) return false;
  try {
    return s?.getItem(KEY(f, userId)) === CONSENT_VERSION;
  } catch {
    return false;
  }
}

// A "Send" tap whose choice couldn't be saved (private mode, storage full)
// still allows that one call: kept in memory, for that member, used once.
const once = new Set<string>();
// Turned off on this page: wins over storage for the rest of this visit, so a
// removal that didn't stick (storage error) still stops every later request.
const turnedOff = new Set<string>();

/** Forgets one-off permissions (sign-out or another account signing in). */
export function forgetOneOffConsent() {
  once.clear();
}

/** Records the member's "Send". Returns true if it was saved for next time. */
export function giveConsent(
  f: ConsentFeature,
  userId: string | null | undefined,
  s: Store | null = store(),
): boolean {
  if (!validUser(userId)) return false;
  turnedOff.delete(KEY(f, userId));
  let saved = false;
  try {
    s?.setItem(KEY(f, userId), CONSENT_VERSION);
    saved = s?.getItem(KEY(f, userId)) === CONSENT_VERSION;
  } catch {
    saved = false;
  }
  if (!saved) once.add(KEY(f, userId));
  notify();
  return saved;
}

/** Turns a feature off for this member. Returns false if it couldn't be removed. */
export function withdrawConsent(
  f: ConsentFeature,
  userId: string | null | undefined,
  s: Store | null = store(),
): boolean {
  if (!validUser(userId)) return true;
  once.delete(KEY(f, userId));
  turnedOff.add(KEY(f, userId));
  let ok = false;
  try {
    s?.removeItem(KEY(f, userId));
    ok = s?.getItem(KEY(f, userId)) !== CONSENT_VERSION;
  } catch {
    ok = false;
  }
  notify();
  return ok;
}

/**
 * Checked synchronously right before every outbound AI request. True if the
 * member has saved consent, or has just tapped Send and it couldn't be saved
 * (that permission is used up by this call). Never true for another account.
 */
export function mayCall(
  f: ConsentFeature,
  userId: string | null | undefined,
  s: Store | null = store(),
): boolean {
  if (!validUser(userId)) return false;
  if (hasConsent(f, userId, s)) return true;
  return once.delete(KEY(f, userId));
}

const listeners = new Set<() => void>();
function notify() {
  for (const l of listeners) l();
}
let watching = false;
export function onConsentChange(l: () => void) {
  listeners.add(l);
  // Turning a feature off in another tab takes effect here too.
  if (!watching && typeof window !== "undefined") {
    watching = true;
    window.addEventListener("storage", (e) => {
      if (e.key === null || e.key.startsWith(PREFIX)) notify();
    });
  }
  return () => {
    listeners.delete(l);
  };
}
