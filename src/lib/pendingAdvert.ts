import { personalGet, personalSet } from "@/lib/accountFence";
// An advert pasted on /sell-free before the member had an account. Kept on
// this device only (never sent anywhere) so the sell form can pick it up
// after they join and add their car. Expires after a week.

const KEY = "revmate-pending-advert";
const MAX_AGE_MS = 7 * 24 * 3600_000;
export const PENDING_ADVERT_MAX = 5000;

export type PendingAdvert = { text: string; wanted: string; kind: "sell" | "swap" };

export function savePendingAdvert(
  text: string,
  extra?: { wanted?: string; kind?: "sell" | "swap" },
) {
  try {
    personalSet(
      KEY,
      JSON.stringify({
        text: text.slice(0, PENDING_ADVERT_MAX),
        wanted: (extra?.wanted ?? "").slice(0, 600),
        kind: extra?.kind ?? "sell",
        savedAt: Date.now(),
      }),
    );
  } catch {
    // Private browsing: they can paste again on the sell page.
  }
}

export function readPendingAdvertDetails(now = Date.now()): PendingAdvert | null {
  try {
    const raw = personalGet(KEY);
    if (!raw) return null;
    const value = JSON.parse(raw) as {
      text?: unknown;
      wanted?: unknown;
      kind?: unknown;
      savedAt?: unknown;
    };
    if (typeof value.text !== "string" || typeof value.savedAt !== "number") return null;
    const wanted = typeof value.wanted === "string" ? value.wanted : "";
    if (now - value.savedAt > MAX_AGE_MS || (!value.text.trim() && !wanted.trim())) {
      personalSet(KEY, null);
      return null;
    }
    return { text: value.text, wanted, kind: value.kind === "swap" ? "swap" : "sell" };
  } catch {
    return null;
  }
}

/** Just the advert text, if there is one. */
export function readPendingAdvert(now = Date.now()): string | null {
  const pending = readPendingAdvertDetails(now);
  return pending?.text.trim() ? pending.text : null;
}

export function clearPendingAdvert() {
  try {
    personalSet(KEY, null);
  } catch {
    // Nothing to clear.
  }
}

const SELL_AFTER_ADD_KEY = "revmate-sell-after-add";

/** Tapped "Add my car" on the sell page: come back to Sell once the car is added. */
export function markSellAfterAdd() {
  try {
    personalSet(SELL_AFTER_ADD_KEY, String(Date.now()));
  } catch {
    // Private browsing: they can tap Sell again.
  }
}

/** True (once) if the member should carry on to Sell after adding a car. */
export function takeSellAfterAdd(now = Date.now()): boolean {
  let marked = false;
  try {
    const at = Number(personalGet(SELL_AFTER_ADD_KEY) ?? 0);
    marked = at > 0 && now - at < 24 * 3600_000;
    personalSet(SELL_AFTER_ADD_KEY, null);
  } catch {
    // Storage unavailable.
  }
  return marked || readPendingAdvert(now) !== null;
}

/** Is this sign-up on its way to the sell or swap steps? Only then is a saved advert shown. */
export function isAdvertSignup(redirect: string | undefined): boolean {
  return !!redirect && /^\/sell(\?|$)/.test(redirect);
}
