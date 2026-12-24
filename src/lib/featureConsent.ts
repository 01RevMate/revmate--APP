// Per-feature consent for features that send something to an outside service.
// Nothing is sent until the member has read what goes where and tapped
// "Send" for that feature. The choice is kept on this device only (no
// account data, no new database column) and can be withdrawn in Settings.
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
    sends: "your car's details and the chosen host's charger type, power and fit (never the host's own notes)",
    to: "the Lovable AI gateway, which uses OpenAI",
    provider: "Lovable AI gateway",
  },
};

/** Bump to ask everyone again if what a feature sends changes. */
export const CONSENT_VERSION = "1";
const KEY = (f: ConsentFeature) => `revmate:consent:${f}`;

type Store = Pick<Storage, "getItem" | "setItem" | "removeItem">;
const store = (): Store | null => {
  try {
    return typeof localStorage === "undefined" ? null : localStorage;
  } catch {
    return null;
  }
};

export function hasConsent(f: ConsentFeature, s: Store | null = store()): boolean {
  try {
    return s?.getItem(KEY(f)) === CONSENT_VERSION;
  } catch {
    return false;
  }
}

export function giveConsent(f: ConsentFeature, s: Store | null = store()) {
  try {
    s?.setItem(KEY(f), CONSENT_VERSION);
  } catch {
    // Private mode etc.: the member is simply asked again next time.
  }
  notify();
}

export function withdrawConsent(f: ConsentFeature, s: Store | null = store()) {
  try {
    s?.removeItem(KEY(f));
  } catch {
    // ignore
  }
  notify();
}

const listeners = new Set<() => void>();
function notify() {
  for (const l of listeners) l();
}
export function onConsentChange(l: () => void) {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}
