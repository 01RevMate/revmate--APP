import { looseDb } from "@/lib/looseDb";

// Growth batch (0109). Every call fails quietly before that SQL has run, so
// nothing here can break a page.

export const isTestAdvert = (title: string | null | undefined) =>
  /\bQA\b|TEST ONLY|DO NOT APPROVE/i.test(title ?? "");

export type DailyFind = { listing_id: string; note: string | null; day: string };

export async function fetchDailyFind(): Promise<DailyFind | null> {
  try {
    const { data, error } = await looseDb.rpc("daily_find");
    if (error || !Array.isArray(data)) return null;
    return (data[0] as DailyFind | undefined) ?? null;
  } catch {
    return null;
  }
}

/** Admin only. Pass null to clear today's pick. */
export async function setDailyFind(listingId: string | null, note?: string) {
  const { error } = await looseDb.rpc("admin_set_daily_find", {
    p_listing: listingId,
    p_note: note ?? null,
  });
  if (error) throw new Error(error.message);
}

export type WaitingFirst = {
  kind: "post" | "advert";
  id: string;
  created_at: string;
  snippet: string | null;
};

export async function fetchWaitingFirstPosts(): Promise<WaitingFirst[] | null> {
  try {
    const { data, error } = await looseDb.rpc("admin_waiting_first_posts");
    if (error || !Array.isArray(data)) return null;
    return data as WaitingFirst[];
  } catch {
    return null;
  }
}

/** One "someone is waiting for your reply" reminder per chat, ever (0109). */
export function nudgeMyWaitingChats() {
  void Promise.resolve(looseDb.rpc("nudge_my_waiting_chats")).catch(() => undefined);
}

export async function setListingCv(listingId: string, knownIssues: string, recentWork: string) {
  const { error } = await looseDb.rpc("set_listing_cv", {
    p_listing: listingId,
    p_known_issues: knownIssues,
    p_recent_work: recentWork,
  });
  if (error) {
    throw new Error(
      /function|schema cache/i.test(error.message)
        ? "This isn't switched on yet. Try again later."
        : error.message,
    );
  }
}

export async function fetchModelOwnerCount(make: string, model: string): Promise<number | null> {
  try {
    const { data, error } = await looseDb.rpc("model_owner_count", {
      p_make: make,
      p_model: model,
    });
    if (error || typeof data !== "number") return null;
    return data;
  } catch {
    return null;
  }
}

/** Members needed before a make/model club is worth starting. */
export const CLUB_OPENS_AT = 10;
