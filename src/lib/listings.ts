import type { CarCondition } from "@/lib/carCondition";
import { supabase } from "@/integrations/supabase/client";
import type { ListingSpecs } from "@/lib/vehicleSpecs";
import { isMissingEndReasonColumn } from "@/lib/garage";
import type { Tables } from "@/integrations/supabase/types";
import { readDamageMarks, type DamageMark } from "@/lib/carDamage";

export type Listing = Tables<"listings">;
export type ListingExtras = Partial<
  Pick<
    Listing,
    | "part_category"
    | "item_condition"
    | "collection_available"
    | "postage_available"
    | "postage_price"
    | "location_district"
    | "location_lat"
    | "location_lng"
    | "co2_gkm"
    | "mpg"
    | "insurance_group"
    | "open_to_offers"
    | "open_to_swaps"
    | "swap_wanted"
  >
>;
export type ListingWithCar = Listing & {
  cars: { make: string; model: string; generation: string } | null;
  garage_cars: {
    id: string;
    nickname: string;
    likes_count: number;
    dislikes_count: number;
    followers_count: number;
  } | null;
};

export type ListingDetail = Listing & {
  cars: { make: string; model: string; generation: string } | null;
  garage_cars: {
    id: string;
    nickname: string;
    make: string;
    model: string;
    year: number | null;
    likes_count: number;
    dislikes_count: number;
    followers_count: number;
  } | null;
  profiles: { username: string; avatar_url: string | null } | null;
};

// Only one photo is required, so listing is quick. More photos (and more
// detail generally) raise the advert strength, which ranks it higher in
// Buy & Sell — see advertStrength() in marketDeals.ts.
export const MIN_CAR_LISTING_PHOTOS = 1;
export const RECOMMENDED_CAR_LISTING_PHOTOS = 8;
export const MAX_CAR_LISTING_PHOTOS = 15;

export type ListingEndReason = "sold_revmate" | "sold_elsewhere" | "withdrawn" | "other";

const LISTING_SELECT =
  "*, cars(make, model, generation), garage_cars(id, nickname, likes_count, dislikes_count, followers_count)";

export async function fetchActiveListings(): Promise<ListingWithCar[]> {
  const { data, error } = await supabase
    .from("listings")
    .select(LISTING_SELECT)
    .eq("status", "active")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data as unknown as ListingWithCar[];
}

export async function fetchListingsForCar(carId: string): Promise<ListingWithCar[]> {
  const { data, error } = await supabase
    .from("listings")
    .select(LISTING_SELECT)
    .eq("car_id", carId)
    .eq("status", "active")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data as unknown as ListingWithCar[];
}

export async function fetchListingById(id: string): Promise<ListingDetail | null> {
  const { data, error } = await supabase
    .from("listings")
    .select(
      "*, cars(make, model, generation), garage_cars(id, nickname, make, model, year, likes_count, dislikes_count, followers_count)",
    )
    .eq("id", id)
    .eq("status", "active")
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  // listings.user_id has no declared FK to profiles (unlike posts), so the
  // seller's profile is fetched separately rather than embedded.
  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("username, avatar_url")
    .eq("user_id", data.user_id)
    .maybeSingle();
  if (profileError) throw profileError;
  return { ...data, profiles: profile } as unknown as ListingDetail;
}

// Used to badge a garage car "For sale" — a car is on the market if it has
// any active listing pointing at it.
export async function fetchListingsForGarageCar(garageCarId: string): Promise<Listing[]> {
  const { data, error } = await supabase
    .from("listings")
    .select("*")
    .eq("garage_car_id", garageCarId)
    .eq("status", "active");
  if (error) throw error;
  return data;
}

// For a profile's "Selling" section.
export async function fetchActiveListingsByUser(userId: string): Promise<ListingWithCar[]> {
  const { data, error } = await supabase
    .from("listings")
    .select(LISTING_SELECT)
    .eq("user_id", userId)
    .eq("status", "active")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data as unknown as ListingWithCar[];
}

// Only the seller's own currently-owned cars — for the sell.tsx picker.
export async function fetchMySellableGarageCars(userId: string) {
  const { data, error } = await supabase
    .from("garage_cars")
    .select(
      "id, nickname, make, model, generation, year, mileage, photo_url, car_id, likes_count, dislikes_count, followers_count, fuel_type, transmission, color, horsepower",
    )
    .eq("user_id", userId)
    .eq("ownership_status", "current")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data;
}

export async function createListing(input: {
  userId: string;
  carId: string | null;
  garageCarId?: string | undefined;
  showCarStats: boolean;
  type: Listing["type"];
  title: string;
  description: string;
  price: number | null;
  mileage?: number | null;
  photos?: string[];
  headline?: string | null;
  locationArea?: string | null;
  /** Vehicle details (0043); only passed once that SQL has run. */
  specs?: Partial<ListingSpecs> | undefined;
  /** Parts details, location, running costs, offers (0051); only once that SQL has run. */
  extras?: ListingExtras | undefined;
  /** Auction columns (0068), from auctionInsert(); only once that SQL has run. */
  auction?: Record<string, unknown> | undefined;
  damageMarks?: DamageMark[];
  /** Spares or repairs / Non-runner (0111). Omitted when the car drives fine. */
  carCondition?: CarCondition | null | undefined;
}): Promise<string> {
  const row = {
    user_id: input.userId,
    car_id: input.carId || null,
    garage_car_id: input.garageCarId || null,
    show_car_stats: input.garageCarId ? input.showCarStats : false,
    type: input.type,
    title: input.title,
    description: input.description,
    price: input.price,
    mileage: input.mileage ?? null,
    photos: input.photos ?? [],
    headline: input.headline || null,
    // Only sent when filled in, so listing still works before the
    // marketplace SQL has run.
    ...(input.locationArea?.trim() ? { location_area: input.locationArea.trim() } : {}),
    ...(input.specs ?? {}),
    ...(input.extras ?? {}),
    ...((input.auction ?? {}) as object),
    ...(input.type === "car" && input.damageMarks
      ? { damage_marks: readDamageMarks(input.damageMarks) }
      : {}),
  };
  const condition =
    input.type === "car" && input.carCondition ? { car_condition: input.carCondition } : {};
  let { data, error } = await supabase
    .from("listings")
    .insert({ ...row, ...condition } as typeof row)
    .select("id")
    .single();
  // Before the 0111 SQL runs there's no car_condition column: post without it
  // (the badge still shows from the advert's wording).
  if (error && "car_condition" in condition && /car_condition/.test(error.message)) {
    ({ data, error } = await supabase.from("listings").insert(row).select("id").single());
  }
  if (error) throw error;
  return data!.id;
}

/** The seller edits their own advert (RLS: only the owner can update it). */
export async function updateListing(
  listingId: string,
  userId: string,
  patch: Partial<
    Pick<
      Listing,
      | "title"
      | "headline"
      | "description"
      | "price"
      | "mileage"
      | "photos"
      | "location_area"
      | "damage_marks"
    >
  > &
    Partial<ListingSpecs> &
    ListingExtras,
  /** Spares or repairs / Non-runner (0111); undefined leaves it alone. */
  carCondition?: CarCondition | null,
) {
  const withCondition =
    carCondition === undefined ? patch : { ...patch, car_condition: carCondition };
  let { data, error } = await supabase
    .from("listings")
    .update(withCondition as typeof patch)
    .eq("id", listingId)
    .eq("user_id", userId)
    .select("id")
    .maybeSingle();
  // Before 0111 there's no car_condition column: save everything else.
  if (error && carCondition !== undefined && /car_condition/.test(error.message)) {
    ({ data, error } = await supabase
      .from("listings")
      .update(patch)
      .eq("id", listingId)
      .eq("user_id", userId)
      .select("id")
      .maybeSingle());
  }
  if (error) throw error;
  if (!data) throw new Error("This advert could not be updated.");
}

/** Links an advert to a garage car the seller just added, so it moves to
 *  Previously owned when the advert ends as sold or swapped. */
export async function linkListingToGarageCar(
  listingId: string,
  userId: string,
  garageCarId: string,
) {
  const { data, error } = await supabase
    .from("listings")
    .update({ garage_car_id: garageCarId, show_car_stats: true })
    .eq("id", listingId)
    .eq("user_id", userId)
    .select("id")
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new Error("This advert could not be updated.");
}

export async function endListing(input: {
  listingId: string;
  userId: string;
  garageCarId: string | null;
  reason: ListingEndReason;
  /** Swapped through any route. Saved as "other" (no database change needed),
   *  and the car still moves to Previously owned. */
  swapped?: boolean;
}): Promise<string[]> {
  const { data, error } = await supabase
    .from("listings")
    .update({ status: input.reason })
    .eq("id", input.listingId)
    .eq("user_id", input.userId)
    .select("id")
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new Error("This advert could not be updated.");

  const warnings: string[] = [];
  const { error: postError } = await supabase
    .from("posts")
    .delete()
    .eq("listing_id", input.listingId)
    .eq("user_id", input.userId);
  if (postError) warnings.push("Its linked feed post could not be removed yet.");

  const sold = input.reason === "sold_revmate" || input.reason === "sold_elsewhere";
  if (input.garageCarId && (sold || input.swapped)) {
    let { error: garageError } = await supabase
      .from("garage_cars")
      .update({ ownership_status: "previous", ownership_end_reason: sold ? "sold" : "other" })
      .eq("id", input.garageCarId)
      .eq("user_id", input.userId);
    if (garageError && isMissingEndReasonColumn(garageError)) {
      ({ error: garageError } = await supabase
        .from("garage_cars")
        .update({ ownership_status: "previous" })
        .eq("id", input.garageCarId)
        .eq("user_id", input.userId));
    }
    if (garageError) warnings.push("The car could not be moved to previously owned yet.");
  }

  return warnings;
}
