// Who is signed in on this tab, and a "fence" for work that started for
// someone. Every change of account (sign-out here or in another tab, an
// ended login, a different account signing in) bumps the epoch
// synchronously, inside the auth client's own event, before React or any
// other listener sees it. Code that awaits something captures a fence first
// and checks it afterwards, so a late answer for A can never act for B.
//
// This module also owns the device storage that belongs to whoever is
// signed in (PERSONAL_KEYS). It records the owner, and on an account change
// it removes only the departing member's things:
//   guest → A        keeps a guest's draft (e.g. an advert pasted on /sell-free)
//   A → guest / B    removes A's things
//   late event in another tab (A left, B already signed in and owns the
//   storage)        removes nothing of B's
import { supabase } from "@/integrations/supabase/client";

/** Device storage that belongs to whoever is signed in (not per-account keys). */
export const PERSONAL_KEYS = [
  "revmate:marketPlace", // market search area
  "revmate:marketCompare",
  "revmate:marketRecentlyViewed",
  "revmate:marketLastVisit",
  "revmate-pending-advert", // pasted advert draft
  "revmate-sell-after-add",
  "revmate:basket",
  "revmate:profile-progress-snooze",
] as const;
/** Per-account keys removed for the member who leaves. */
export const personalKeysFor = (userId: string) => [`revmate:business-draft:${userId}`];
/** Which member PERSONAL_KEYS currently belong to (absent = a guest or not yet recorded). */
export const OWNER_KEY = "revmate:device-owner";

export type Store = Pick<Storage, "removeItem" | "setItem" | "getItem">;
export const deviceStore = (): Store | null => {
  try {
    return typeof localStorage === "undefined" ? null : localStorage;
  } catch {
    return null;
  }
};

let epoch = 0;
let current: string | null | undefined; // undefined until the first auth event
type Change = { from: string | null; to: string | null; epoch: number };
const listeners = new Set<(c: Change) => void>();

/** The member signed in on this tab right now (null = guest or not known yet). */
export const currentAccount = () => current ?? null;

/** True while nothing has changed since it was made, and `uid` is still the one signed in. */
export type Fence = { uid: string | null; alive: () => boolean };
export function fenceFor(uid: string | null): Fence {
  const e = epoch;
  return { uid, alive: () => epoch === e && (current ?? null) === uid };
}

/** Runs synchronously on every account change (before React re-renders). */
export function onAccountChange(fn: (c: Change) => void) {
  listeners.add(fn);
  return () => void listeners.delete(fn);
}

function safely(fn: () => void) {
  try {
    fn();
  } catch {
    /* storage unavailable */
  }
}

/** Removes the departing member's device storage, never someone else's. */
export function forgetDeparting(
  from: string | null,
  to: string | null,
  s: Store | null = deviceStore(),
) {
  if (!s) return;
  let owner: string | null = null;
  safely(() => (owner = s.getItem(OWNER_KEY)));
  if (from) {
    for (const k of personalKeysFor(from)) safely(() => s.removeItem(k));
    // Not recorded yet counts as theirs (stored before this release).
    if (owner === null || owner === from) {
      for (const k of PERSONAL_KEYS) safely(() => s.removeItem(k));
      owner = null;
      safely(() => s.removeItem(OWNER_KEY));
    }
  }
  // Someone else (another tab's newer sign-in) owns it: leave it alone.
  if (owner !== null && owner !== to) return;
  if (to) safely(() => s.setItem(OWNER_KEY, to));
}

/**
 * Called on a fresh start with the restored login (or none). Things left by
 * a member whose sign-out this device never processed (the login ended while
 * the app was closed, or an older version) are removed.
 */
export function settleOnStart(uid: string | null, s: Store | null = deviceStore()) {
  if (!s) return;
  let owner: string | null = null;
  safely(() => (owner = s.getItem(OWNER_KEY)));
  if (owner && owner !== uid) forgetDeparting(owner, uid, s);
  else if (uid && !owner) safely(() => s.setItem(OWNER_KEY, uid));
}

/** Records an account change. Exported for tests; the app calls it from the auth event. */
export function noteAccount(uid: string | null) {
  if (current === undefined) {
    current = uid;
    settleOnStart(uid);
    return;
  }
  if (uid === current) return;
  const from = current;
  current = uid;
  epoch += 1;
  forgetDeparting(from, uid);
  const change = { from, to: uid, epoch };
  for (const fn of [...listeners]) {
    try {
      fn(change);
    } catch {
      /* one listener must not stop the others */
    }
  }
}

/** Test helper: start over as a fresh tab. */
export function resetFenceForTests() {
  epoch = 0;
  current = undefined;
  listeners.clear();
}

// Registered when this module is first imported (before any component's
// listener), so the fence moves before anything else reacts to the event.
if (typeof window !== "undefined") {
  supabase.auth.onAuthStateChange((_event, session) => noteAccount(session?.user?.id ?? null));
}
