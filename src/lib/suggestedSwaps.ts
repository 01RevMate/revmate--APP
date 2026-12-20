import { looseDb } from "@/lib/looseDb";
import type { ConfirmedPrefs } from "@/lib/swapWants";

// Suggested Swaps (0104). The matching itself happens in the database
// (suggest_swaps), so other owners' preferences never reach this device.

export type SavedPrefs = ConfirmedPrefs & { confirmed_at: string; wording_changed: boolean };

export type Suggestion = {
  listing_id: string;
  title: string;
  photo: string | null;
  year: number | null;
  mileage: number | null;
  price: number | null;
  you_want: string;
  they_want: string;
  cash_note: string | null;
  miles_band: number | null;
  score: number;
};

/** null = none saved yet. Throws if the SQL isn't live (feature stays hidden). */
export async function fetchMyPrefs(listingId: string): Promise<SavedPrefs | null> {
  const { data, error } = await looseDb.rpc("get_my_swap_prefs", { p_listing: listingId });
  if (error) throw new Error(error.message);
  return (data as SavedPrefs | null) ?? null;
}

export async function saveMyPrefs(listingId: string, prefs: ConfirmedPrefs): Promise<void> {
  const { data, error } = await looseDb.rpc("save_my_swap_prefs", {
    p_listing: listingId,
    p_prefs: prefs,
  });
  if (error) throw new Error(error.message);
  if (data !== true) throw new Error("Couldn't save. Is this still your advert?");
}

export async function fetchSuggestions(listingId: string): Promise<Suggestion[]> {
  const { data, error } = await looseDb.rpc("suggest_swaps", { p_listing: listingId });
  if (error) throw new Error(error.message);
  return (data as Suggestion[] | null) ?? [];
}

export type SuggestionEvent = "shown" | "view" | "offer_start" | "offer_sent";

/** Adds one to a daily total. No member, advert or message is recorded. */
export function noteSuggestion(event: SuggestionEvent): void {
  void Promise.resolve(looseDb.rpc("note_swap_suggestion", { p_event: event })).catch(
    () => undefined,
  );
}

const article = (label: string) =>
  /^[aeiou]/i.test(label) && !/^(uni|eu|one)/i.test(label) ? "an" : "a";

/** The two factual lines shown on a suggestion. */
export function reasonLines(s: Pick<Suggestion, "you_want" | "they_want">): [string, string] {
  return [
    `You said you'd take ${article(s.you_want)} ${s.you_want}. This is one.`,
    `This owner said they'd consider ${article(s.they_want)} ${s.they_want}, and yours is one.`,
  ];
}

export function milesText(band: number | null): string | null {
  if (band == null) return null;
  return band === 0 ? "Under 5 miles away" : `About ${band} miles away`;
}

/** Marks an advert link as coming from a suggestion (for the counts only). */
export const FROM_SUGGESTED = "suggested";
