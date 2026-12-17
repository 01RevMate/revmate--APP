// Words for sharing an advert: the link preview on Facebook/WhatsApp, the
// captions in Admin → Promote, and the seller's "share your advert" card.
// Pure: built only from what the advert already shows publicly (no names,
// numbers or exact locations).
import { dealIntent } from "@/lib/dealIntent";

export type ShareableListing = {
  id: string;
  title: string;
  type?: string | null;
  year?: number | null;
  make?: string | null;
  model?: string | null;
  mileage?: number | null;
  price?: number | string | null;
  open_to_swaps?: boolean | null;
  open_to_offers?: boolean | null;
  swap_wanted?: string | null;
  location_area?: string | null;
  created_at?: string;
  views_count?: number | null;
};

const pounds = (value: number | string) => `£${Number(value).toLocaleString("en-GB")}`;

/** "2011 Audi A5", or the advert title when the car details aren't there. */
export function shareName(l: ShareableListing): string {
  const car = [l.year, l.make, l.model].filter(Boolean).join(" ").trim();
  return car && l.make ? car : l.title;
}

/** "£9,500", "£4,000 or swap", "Up for swap" or "Open to offers or swaps". */
export function sharePriceLine(l: ShareableListing): string {
  const intent = dealIntent(l);
  if (intent === "sale") return l.price != null ? pounds(l.price) : "For sale";
  if (intent === "sale_or_swap") return `${pounds(l.price!)} or swap`;
  if (intent === "swap") return "Up for swap";
  return "Open to offers or swaps";
}

/** "149,000 miles · Leeds" */
export function shareFacts(l: ShareableListing): string {
  return [
    l.mileage != null ? `${Number(l.mileage).toLocaleString("en-GB")} miles` : null,
    l.location_area?.trim() || null,
  ]
    .filter(Boolean)
    .join(" · ");
}

/** What they'd swap for, tidied, or null if it's the default "open to ideas". */
export function shareWants(l: ShareableListing): string | null {
  const wants = l.swap_wanted?.replace(/\s+/g, " ").trim();
  if (!wants || !l.open_to_swaps || /^open to ideas/i.test(wants)) return null;
  return wants.length > 80 ? `${wants.slice(0, 77)}…` : wants;
}

/** The whole caption for one advert, ready to paste into a group. */
export function shareCaption(l: ShareableListing, url: string): string {
  const swap = dealIntent(l) !== "sale";
  const wants = shareWants(l);
  return [
    `${shareName(l)}${swap ? " up for swap" : " for sale"}`,
    [sharePriceLine(l), shareFacts(l)].filter(Boolean).join(" · "),
    wants ? `Would swap for: ${wants}` : null,
    swap
      ? "Got something to swap? Message the owner free on RevMate:"
      : "See the photos and message the seller free on RevMate:",
    url,
  ]
    .filter(Boolean)
    .join("\n");
}

/** One "new this week" post listing several adverts. */
export function roundUpCaption(listings: ShareableListing[], url: string): string {
  const lines = listings.slice(0, 10).map((l) => `• ${shareName(l)}: ${sharePriceLine(l)}`);
  return ["New on RevMate this week", ...lines, "See them all and post yours free:", url].join(
    "\n",
  );
}

/** The seller card's headline: real views, never made up. */
export function viewsHeadline(l: ShareableListing): string {
  const views = Math.max(0, Number(l.views_count ?? 0));
  const name = l.make ? [l.make, l.model].filter(Boolean).join(" ") : l.title;
  if (views === 0) return `Your ${name} is live`;
  return `Your ${name} has had ${views} ${views === 1 ? "view" : "views"}`;
}

export const SHARE_NUDGE_AFTER_MS = 18 * 3600_000;
export const SHARE_NUDGE_UNTIL_MS = 14 * 24 * 3600_000;

/** The seller's newest live advert that's a day old and they haven't shared or closed yet. */
export function pickShareNudge<T extends ShareableListing>(
  listings: T[],
  doneIds: string[],
  now: number,
): T | null {
  return (
    listings
      .filter((l) => {
        const age = now - new Date(l.created_at ?? 0).getTime();
        return (
          age >= SHARE_NUDGE_AFTER_MS && age <= SHARE_NUDGE_UNTIL_MS && !doneIds.includes(l.id)
        );
      })
      .sort((a, b) => (b.created_at ?? "").localeCompare(a.created_at ?? ""))[0] ?? null
  );
}

const doneKey = (userId: string) => `revmate:share-nudge-done:${userId}`;

export function shareNudgeDone(userId: string): string[] {
  try {
    const raw = JSON.parse(localStorage.getItem(doneKey(userId)) ?? "[]");
    return Array.isArray(raw) ? raw.filter((v): v is string => typeof v === "string") : [];
  } catch {
    return [];
  }
}

export function markShareNudgeDone(userId: string, listingId: string) {
  try {
    const next = [...new Set([...shareNudgeDone(userId), listingId])].slice(-50);
    localStorage.setItem(doneKey(userId), JSON.stringify(next));
  } catch {
    /* Storage is optional: it just won't be remembered. */
  }
}
