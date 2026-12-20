// Why an advert came down. The owner taps one when they end it, so we always
// get an answer. The advert's own status stays the same set as before
// (sold_revmate / sold_elsewhere / withdrawn / other), and the finer reason is
// saved privately with record_listing_end (0103): only admins see the counts.

import { looseDb } from "@/lib/looseDb";
import type { ListingEndReason } from "@/lib/listings";

export type EndReasonId =
  | "sold_revmate"
  | "sold_elsewhere"
  | "swapped"
  | "keeping"
  | "break"
  | "no_interest"
  | "time_wasters"
  | "other";

export type EndChoice = {
  id: EndReasonId;
  title: string;
  hint: string;
  /** What the advert's status becomes. */
  status: ListingEndReason;
  /** Swapped: the car moves to Previously owned. */
  swapped?: boolean;
  /** Only shown for car adverts open to swaps. */
  swapsOnly?: boolean;
  /** Asks for a short note before ending. */
  note?: boolean;
};

export const END_CHOICES: EndChoice[] = [
  {
    id: "sold_revmate",
    title: "Sold through RevMate",
    hint: "The buyer found it here.",
    status: "sold_revmate",
  },
  {
    id: "sold_elsewhere",
    title: "Sold somewhere else",
    hint: "It sold through another place.",
    status: "sold_elsewhere",
  },
  {
    id: "swapped",
    title: "Swapped it",
    hint: "You swapped it for another car.",
    status: "other",
    swapped: true,
    swapsOnly: true,
  },
  {
    id: "keeping",
    title: "Keeping the car",
    hint: "Changed my mind, it's staying.",
    status: "withdrawn",
  },
  {
    id: "break",
    title: "Taking a break",
    hint: "We'll remind you to relist in a week.",
    status: "withdrawn",
  },
  {
    id: "no_interest",
    title: "Not enough interest",
    hint: "Too few messages or offers.",
    status: "withdrawn",
  },
  {
    id: "time_wasters",
    title: "Too many time-wasters",
    hint: "Messages that went nowhere.",
    status: "withdrawn",
  },
  {
    id: "other",
    title: "Something else",
    hint: "Tell us in a few words.",
    status: "other",
    note: true,
  },
];

export const END_REASON_LABEL: Record<EndReasonId, string> = Object.fromEntries(
  END_CHOICES.map((c) => [c.id, c.title]),
) as Record<EndReasonId, string>;

/** The choices that fit this advert. */
export function endChoicesFor(listing: { type: string; open_to_swaps: boolean }): EndChoice[] {
  return END_CHOICES.filter(
    (c) => !c.swapsOnly || (listing.type === "car" && listing.open_to_swaps),
  );
}

export const END_NOTE_MAX = 300;

/**
 * Saves the reason privately. Never blocks ending the advert: before the SQL
 * runs, or if it fails, the advert is still ended as normal.
 */
export async function recordEndReason(
  listingId: string,
  reason: EndReasonId,
  note?: string,
): Promise<boolean> {
  try {
    const trimmed = (note ?? "").trim().slice(0, END_NOTE_MAX);
    const { data, error } = await looseDb.rpc("record_listing_end", {
      p_listing: listingId,
      p_reason: reason,
      p_note: trimmed || null,
    });
    return !error && data === true;
  } catch {
    return false;
  }
}

/** Sends any "ready to relist?" nudges that are due (fails quietly before 0103). */
export function sendDueRelistReminders() {
  void Promise.resolve(looseDb.rpc("send_my_relist_reminders")).catch(() => undefined);
}
