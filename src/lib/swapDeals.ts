import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

export type SwapDeal = Tables<"swap_deals">;
export type SwapStatus = SwapDeal["status"];
type DealCore = Pick<SwapDeal, "status" | "owner_id" | "proposer_id" | "owner_agreed_at" | "proposer_agreed_at" | "owner_done_at" | "proposer_done_at" | "meet_date">;

const gbp = (n: number) => `£${Math.abs(n).toLocaleString("en-GB")}`;

/** Cash is from the proposer's side: positive means the proposer adds cash. */
export function cashLabel(cash: number, proposerName: string, ownerName: string): string {
  if (!cash) return "Straight swap, no cash";
  return cash > 0 ? `${proposerName} adds ${gbp(cash)}` : `${ownerName} adds ${gbp(cash)}`;
}

export const STATUS_LABEL: Record<string, string> = {
  pending: "Swap invitation",
  countered: "Counter offer",
  accepted: "Agree the terms",
  agreed: "Agreed — arrange handover",
  completed: "Swap done",
  declined: "Declined",
  withdrawn: "Withdrawn",
  cancelled: "Called off",
};

export type SwapAction = "accept" | "decline" | "counter" | "withdraw" | "cancel" | "meet" | "agree" | "done";

/** What this member can do right now. Mirrors the rules in respond_swap. */
export function allowedActions(d: DealCore, me: string): SwapAction[] {
  const isOwner = me === d.owner_id;
  if (!isOwner && me !== d.proposer_id) return [];
  const myTurn = (d.status === "pending" && isOwner) || (d.status === "countered" && !isOwner);
  const out: SwapAction[] = [];
  if (myTurn) out.push("accept", "counter", "decline");
  if (d.status === "pending" || d.status === "countered") out.push("withdraw");
  if (d.status === "accepted") {
    out.push("meet");
    const agreed = isOwner ? d.owner_agreed_at : d.proposer_agreed_at;
    if (!agreed && d.meet_date) out.push("agree");
  }
  if (d.status === "agreed" && !(isOwner ? d.owner_done_at : d.proposer_done_at)) out.push("done");
  if (d.status === "accepted" || d.status === "agreed") out.push("cancel");
  return out;
}

/** Parses "1500", "-500" or "£1,500" into whole pounds; null when invalid. */
export function parseCash(raw: string): number | null {
  const cleaned = raw.replace(/[£,\s]/g, "");
  if (cleaned === "") return 0;
  if (!/^-?\d+$/.test(cleaned)) return null;
  const n = Number(cleaned);
  return Math.abs(n) > 1_000_000 ? null : n;
}

export async function proposeSwap(args: { listingId: string; title: string; details: string; cash: number; note: string; photo?: string | null; offeredListing?: string | null; offeredCar?: string | null }) {
  const { data, error } = await supabase.rpc("propose_swap_with_photo", {
    target_listing: args.listingId,
    offered_title: args.title,
    offered_details: args.details,
    cash: args.cash,
    swap_note: args.note,
    ...(args.photo ? { offered_photo_url: args.photo } : {}),
    ...(args.offeredListing ? { offered_listing: args.offeredListing } : {}),
    ...(args.offeredCar ? { offered_car: args.offeredCar } : {}),
  });
  if (error) throw new Error(error.message);
  return data as string;
}

export async function respondSwap(dealId: string, action: SwapAction, extra: { cash?: number; meet?: string } = {}) {
  const { error } = await supabase.rpc("respond_swap", {
    target_deal: dealId,
    swap_action: action,
    ...(extra.cash !== undefined ? { new_cash: extra.cash } : {}),
    ...(extra.meet ? { new_meet: extra.meet } : {}),
  });
  if (error) throw new Error(error.message);
}

export async function rateSwap(dealId: string, stars: number, review: string) {
  const { error } = await supabase.rpc("rate_swap", { target_deal: dealId, stars, review });
  if (error) throw new Error(error.message);
}

const DEAL_SELECT = "*, listing:listings!swap_deals_listing_id_fkey(id, title, description, photos, price, mileage, year, make, model), owner:profiles!swap_deals_owner_id_fkey(user_id, username, avatar_url), proposer:profiles!swap_deals_proposer_id_fkey(user_id, username, avatar_url)";

export async function fetchMyDeals(userId: string) {
  const { data, error } = await supabase.from("swap_deals").select(DEAL_SELECT)
    .or(`owner_id.eq.${userId},proposer_id.eq.${userId}`).order("updated_at", { ascending: false }).limit(100);
  if (error) throw error;
  return data ?? [];
}

export async function fetchDeal(id: string) {
  const { data, error } = await supabase.from("swap_deals").select(DEAL_SELECT).eq("id", id).maybeSingle();
  if (error) throw error;
  return data;
}

export async function fetchDealRatings(id: string) {
  const { data, error } = await supabase.from("swap_ratings").select("*").eq("deal_id", id);
  if (error) throw error;
  return data ?? [];
}

export async function fetchMySwapCars(userId: string) {
  const [g, l] = await Promise.all([
    supabase.from("garage_cars").select("id, make, model, year, nickname, mileage, photo_url").eq("user_id", userId).eq("ownership_status", "current"),
    supabase.from("listings").select("id, title, make, model, year, mileage, description, photos").eq("user_id", userId).eq("type", "car").eq("status", "active"),
  ]);
  if (g.error) throw g.error;
  if (l.error) throw l.error;
  return { garage: g.data ?? [], listings: l.data ?? [] };
}

export async function fetchSwapRating(userId: string) {
  const { data } = await supabase.from("swap_ratings").select("rating").eq("rated_id", userId);
  const rows = data ?? [];
  return { count: rows.length, average: rows.length ? rows.reduce((s, r) => s + r.rating, 0) / rows.length : 0 };
}
