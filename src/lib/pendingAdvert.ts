// An advert pasted on /sell-free before the member had an account. Kept on
// this device only (never sent anywhere) so the sell form can pick it up
// after they join and add their car. Expires after a week.

const KEY = "revmate-pending-advert";
const MAX_AGE_MS = 7 * 24 * 3600_000;
export const PENDING_ADVERT_MAX = 5000;

export function savePendingAdvert(text: string) {
  try {
    localStorage.setItem(
      KEY,
      JSON.stringify({ text: text.slice(0, PENDING_ADVERT_MAX), savedAt: Date.now() }),
    );
  } catch {
    // Private browsing: they can paste again on the sell page.
  }
}

export function readPendingAdvert(now = Date.now()): string | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const value = JSON.parse(raw) as { text?: unknown; savedAt?: unknown };
    if (typeof value.text !== "string" || typeof value.savedAt !== "number") return null;
    if (now - value.savedAt > MAX_AGE_MS || !value.text.trim()) {
      localStorage.removeItem(KEY);
      return null;
    }
    return value.text;
  } catch {
    return null;
  }
}

export function clearPendingAdvert() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // Nothing to clear.
  }
}

const SELL_AFTER_ADD_KEY = "revmate-sell-after-add";

/** Tapped "Add my car" on the sell page: come back to Sell once the car is added. */
export function markSellAfterAdd() {
  try {
    localStorage.setItem(SELL_AFTER_ADD_KEY, String(Date.now()));
  } catch {
    // Private browsing: they can tap Sell again.
  }
}

/** True (once) if the member should carry on to Sell after adding a car. */
export function takeSellAfterAdd(now = Date.now()): boolean {
  let marked = false;
  try {
    const at = Number(localStorage.getItem(SELL_AFTER_ADD_KEY) ?? 0);
    marked = at > 0 && now - at < 24 * 3600_000;
    localStorage.removeItem(SELL_AFTER_ADD_KEY);
  } catch {
    // Storage unavailable.
  }
  return marked || readPendingAdvert(now) !== null;
}
