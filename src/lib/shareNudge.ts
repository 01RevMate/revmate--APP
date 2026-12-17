import { supabase } from "@/integrations/supabase/client";
import {
  pickShareNudge,
  SHARE_NUDGE_AFTER_MS,
  SHARE_NUDGE_UNTIL_MS,
  shareNudgeDone,
  type ShareableListing,
} from "@/lib/listingShare";

export type ShareCandidate = ShareableListing & { photos: string[] | null };

/** The member's own live advert to suggest sharing, if one is due. Never throws. */
export async function findShareCandidate(userId: string): Promise<ShareCandidate | null> {
  try {
    const now = Date.now();
    const { data, error } = await supabase
      .from("listings")
      .select(
        "id, title, type, year, make, model, mileage, price, open_to_swaps, open_to_offers, swap_wanted, location_area, created_at, views_count, photos",
      )
      .eq("user_id", userId)
      .eq("status", "active")
      .lte("created_at", new Date(now - SHARE_NUDGE_AFTER_MS).toISOString())
      .gte("created_at", new Date(now - SHARE_NUDGE_UNTIL_MS).toISOString())
      .order("created_at", { ascending: false })
      .limit(5);
    if (error || !data) return null;
    return pickShareNudge(data as ShareCandidate[], shareNudgeDone(userId), now);
  } catch {
    return null;
  }
}
