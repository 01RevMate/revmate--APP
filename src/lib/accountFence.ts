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
import { onSignedOutMessage, SIGNED_OUT_CHANNEL, storedUidNow } from "@/lib/authSession";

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

// Owner-gated access. A member's things are only ever read or written while
// the recorded owner is the one signed in now. If removing the departing
// member's things fails, the owner is NOT relabelled: the data stays marked
// as theirs (or quarantined), so the next person reads nothing and writes
// nothing until a clean-up succeeds. Guests (no owner recorded) keep their
// draft into their first login.
export const QUARANTINE = "!quarantine";

/** Where the saved login is read from (swappable in tests). */
export const persisted = { uid: (): string | null | undefined => storedUidNow() };

/**
 * Whose things may be used right now: the account actually saved on this
 * device, and only while this tab agrees with it. A tab that hasn't heard
 * about another tab's sign-in/out yet (or storage it can't read) gets
 * undefined, and every read/write fails closed.
 */
function whoNow(): string | null | undefined {
  const saved = persisted.uid();
  if (saved === undefined) return undefined;
  if (current !== undefined && current !== saved) return undefined;
  return saved;
}

function readOwner(s: Store): { ok: true; owner: string | null } | { ok: false } {
  try {
    return { ok: true, owner: s.getItem(OWNER_KEY) };
  } catch {
    return { ok: false };
  }
}

/** Removes `keys` and confirms each is gone. */
function removeAll(keys: readonly string[], s: Store): boolean {
  let ok = true;
  for (const k of keys) {
    try {
      s.removeItem(k);
      if (s.getItem(k) !== null) ok = false;
    } catch {
      ok = false;
    }
  }
  return ok;
}

function setOwner(to: string | null, s: Store): boolean {
  try {
    if (to) s.setItem(OWNER_KEY, to);
    else s.removeItem(OWNER_KEY);
    return s.getItem(OWNER_KEY) === to;
  } catch {
    return false;
  }
}

/**
 * Removes the departing member's device storage, never someone else's.
 * Returns false if anything couldn't be confirmed; their things then stay
 * marked as theirs (or quarantined), so `to` can't read them.
 */
export function forgetDeparting(
  from: string | null,
  to: string | null,
  s: Store | null = deviceStore(),
): boolean {
  if (!s) return true;
  // Per-account keys are named after the member, so they can't leak even if
  // this fails; still removed.
  const ok = from ? removeAll(personalKeysFor(from), s) : true;
  const read = readOwner(s);
  if (!read.ok) return false; // can't tell whose: readers fail closed too
  const owner = read.owner;
  // Someone else (another tab's newer sign-in) owns it: leave it alone.
  if (owner !== null && owner !== from && owner !== QUARANTINE) return ok;
  if (from === null && owner === null) {
    // guest → member: the guest's draft becomes theirs.
    return setOwner(to, s) && ok;
  }
  // A → guest / B (or an earlier quarantine): clear, confirm, then relabel.
  if (!removeAll(PERSONAL_KEYS, s)) {
    if (owner !== QUARANTINE) setOwner(QUARANTINE, s);
    return false;
  }
  return setOwner(to, s) && ok;
}

/**
 * Called on a fresh start with the restored login (or none). Things left by
 * a member whose sign-out this device never processed (the login ended while
 * the app was closed, or an older version) are removed.
 */
export function settleOnStart(uid: string | null, s: Store | null = deviceStore()) {
  if (!s) return;
  const read = readOwner(s);
  if (!read.ok) return;
  if (read.owner && read.owner !== uid) forgetDeparting(read.owner, uid, s);
  else if (uid && !read.owner) setOwner(uid, s);
}

/** True if PERSONAL_KEYS may be used for whoever is signed in now (retries a quarantine). */
function mayUse(s: Store): boolean {
  const who = whoNow();
  if (who === undefined) return false;
  const read = readOwner(s);
  if (!read.ok) return false;
  if (read.owner === who) return true;
  if (read.owner === null && who === null) return true;
  if (read.owner === null) return setOwner(who, s); // guest draft → first login
  if (read.owner === QUARANTINE) return forgetDeparting(null, who, s) || false;
  return false; // still someone else's
}

/** Reads one of PERSONAL_KEYS for whoever is signed in; null if not theirs or unreadable. */
export function personalGet(key: (typeof PERSONAL_KEYS)[number], s = deviceStore()): string | null {
  if (!s || !mayUse(s)) return null;
  try {
    return s.getItem(key);
  } catch {
    return null;
  }
}

/**
 * Writes (or removes, with null) one of PERSONAL_KEYS for whoever is signed
 * in. Pass the fence captured before an await so a late write for A never
 * lands for B. Returns false if it wasn't written.
 */
export function personalSet(
  key: (typeof PERSONAL_KEYS)[number],
  value: string | null,
  fence?: Fence,
  s = deviceStore(),
): boolean {
  if (fence && !fence.alive()) return false;
  if (!s || !mayUse(s)) return false;
  try {
    if (value === null) s.removeItem(key);
    else s.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

/** A null (signed-out) event is stale when a login is saved on the device. */
export function accountEventIsStale(saved: string | null | undefined): boolean {
  return typeof saved === "string";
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
  supabase.auth.onAuthStateChange((_event, session) => {
    const uid = session?.user?.id ?? null;
    // A late "signed out" (e.g. another tab's SDK) while a login is saved
    // again is stale: keep following what's actually stored.
    if (uid === null && accountEventIsStale(persisted.uid())) return;
    noteAccount(uid);
  });
  try {
    const ch = new BroadcastChannel(SIGNED_OUT_CHANNEL);
    ch.onmessage = (e: MessageEvent<{ uid?: unknown }>) =>
      void onSignedOutMessage(e.data?.uid, currentAccount).catch(() => {});
  } catch {
    /* no BroadcastChannel: other tabs update on their next auth event */
  }
}
