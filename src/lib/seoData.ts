import { supabase } from "@/integrations/supabase/client";
import { fetchPublicProfile } from "@/lib/publicProfiles";
import { usernameLookupCandidates } from "@/lib/usernames";

// Small, fast lookups used only to build search and link-preview tags in
// route loaders. They run as a signed-out visitor on the server, so row
// level security means nothing private (followers-only posts, private
// groups, blocked accounts) can ever leak into a preview. They never throw:
// a missing preview must not break the page.

const TIMEOUT_MS = 2500;

async function safely<T>(run: () => PromiseLike<T>): Promise<T | null> {
  try {
    return await Promise.race([
      run(),
      new Promise<null>((resolve) => setTimeout(() => resolve(null), TIMEOUT_MS)),
    ]);
  } catch {
    return null;
  }
}

export type ListingSeo = {
  id: string;
  title: string;
  description: string | null;
  headline: string | null;
  price: number | null;
  open_to_swaps: boolean;
  open_to_offers: boolean | null;
  swap_wanted: string | null;
  year: number | null;
  make: string | null;
  model: string | null;
  photos: string[];
  type: string;
  mileage: number | null;
  created_at: string;
  location_area?: string | null;
  seller: string | null;
  car: { make: string; model: string; year: number | null } | null;
};

export function fetchListingSeo(id: string) {
  return safely(async (): Promise<ListingSeo | null> => {
    const { data } = await supabase
      .from("listings")
      .select("*, garage_cars(make, model, year), cars(make, model)")
      .eq("id", id)
      .eq("status", "active")
      .maybeSingle();
    if (!data) return null;
    const { data: seller } = await supabase
      .from("profiles")
      .select("username")
      .eq("user_id", data.user_id)
      .maybeSingle();
    const row = data as typeof data & { location_area?: string | null };
    const car = row.garage_cars
      ? { make: row.garage_cars.make, model: row.garage_cars.model, year: row.garage_cars.year }
      : row.cars
        ? { make: row.cars.make, model: row.cars.model, year: null }
        : null;
    return {
      id: row.id,
      title: row.title,
      description: row.description,
      headline: row.headline,
      price: row.price,
      open_to_swaps: row.open_to_swaps,
      open_to_offers: row.open_to_offers ?? null,
      swap_wanted: row.swap_wanted ?? null,
      year: row.year ?? null,
      make: row.make ?? car?.make ?? null,
      model: row.model ?? car?.model ?? null,
      photos: row.photos ?? [],
      type: row.type,
      mileage: row.mileage,
      created_at: row.created_at,
      location_area: row.location_area ?? null,
      seller: seller?.username ?? null,
      car,
    };
  });
}

export function fetchPostSeo(id: string) {
  return safely(async () => {
    const { data } = await supabase
      .from("posts")
      .select(
        "id, body, created_at, category, audience, group_id, issue_status, issue_fix, listings(status, photos), profiles!posts_user_id_fkey(username, avatar_url), post_images(image_url, position)",
      )
      .eq("id", id)
      .maybeSingle();
    return data as {
      id: string;
      body: string;
      created_at: string;
      category: string;
      audience: string;
      group_id: string | null;
      listings: { status: string; photos?: string[] | null } | null;
      issue_status: string | null;
      issue_fix: string | null;
      profiles: { username: string; avatar_url: string | null } | null;
      post_images: { image_url: string; position: number }[] | null;
    } | null;
  });
}

export function fetchProfileSeo(username: string) {
  return safely(async () => {
    const visibility = await fetchPublicProfile(username);
    // Not public (e.g. under 18): no preview, not in Google.
    if (visibility.status === "private") return null;
    let query = supabase
      .from("profiles")
      .select("user_id, username, bio, avatar_url, cover_photo_url, verified_type");
    query =
      visibility.status === "public"
        ? query.eq("user_id", visibility.userId)
        : query.in("username", usernameLookupCandidates(username));
    const { data } = await query.limit(1).maybeSingle();
    if (!data) return null;
    const { data: cars } = await supabase
      .from("garage_cars")
      .select("make, model, photo_url")
      .eq("user_id", data.user_id)
      .eq("ownership_status", "current")
      .limit(5);
    return { ...data, cars: cars ?? [], isPublic: visibility.status === "public" };
  });
}

export function fetchGarageCarSeo(id: string, username: string) {
  return safely(async () => {
    const visibility = await fetchPublicProfile(username);
    if (visibility.status === "private") return null;
    const { data } = await supabase
      .from("garage_cars")
      .select(
        "id, user_id, nickname, make, model, year, generation, spec, bio, photo_url, horsepower",
      )
      .eq("id", id)
      .maybeSingle();
    if (!data) return null;
    if (visibility.status === "public" && data.user_id !== visibility.userId) return null;
    return {
      ...data,
      isPublic: visibility.status === "public",
      ownerUsername: visibility.status === "public" ? visibility.username : username,
    };
  });
}

export function fetchGroupSeo(slug: string) {
  return safely(async () => {
    const { data } = await supabase
      .from("community_groups")
      .select("name, description, make_name, model_name, member_count, visibility")
      .eq("slug", slug)
      .maybeSingle();
    return data;
  });
}

export function fetchMeetSeo(id: string) {
  return safely(async () => {
    const { data } = await supabase
      .from("car_meets")
      .select(
        "id, title, description, starts_at, ends_at, location_name, address, cover_url, cancelled_at",
      )
      .eq("id", id)
      .maybeSingle();
    return data;
  });
}

// Business page SEO data: name, rating and a few recent reviews for structured data.
export type BusinessSeo = {
  name: string;
  category: string;
  description: string | null;
  town: string | null;
  logo_url: string | null;
  rating_avg: number;
  reviews_count: number;
  website: string | null;
  phone: string | null;
  reviews: { rating: number; body: string; created_at: string; username: string | null }[];
};

export function fetchBusinessSeo(id: string) {
  return safely(async (): Promise<BusinessSeo | null> => {
    const { data } = await supabase
      .from("businesses")
      .select(
        "name, category, description, town, logo_url, rating_avg, reviews_count, website, phone",
      )
      .eq("id", id)
      .maybeSingle();
    if (!data) return null;
    // A few recent reviews for Review structured data. Hidden reviews are never included.
    const { data: reviews } = await supabase
      .from("business_reviews")
      .select("rating, body, created_at, profiles!business_reviews_user_id_fkey(username)")
      .eq("business_id", id)
      .is("hidden_at", null)
      .order("created_at", { ascending: false })
      .limit(5);
    return {
      ...data,
      reviews: (
        (reviews ?? []) as unknown as {
          rating: number;
          body: string;
          created_at: string;
          profiles: { username: string } | null;
        }[]
      ).map((r) => ({
        rating: r.rating,
        body: r.body,
        created_at: r.created_at,
        username: r.profiles?.username ?? null,
      })),
    };
  });
}

/** One live advert as search engines and link readers see it on Buy & Sell. */
export type ListingLinkSeo = {
  id: string;
  title: string;
  price: number | null;
  open_to_swaps: boolean;
  type: string;
  mileage: number | null;
  photo: string | null;
};

/**
 * The newest live adverts for the Buy & Sell and swap pages, so their HTML
 * lists real adverts before the app loads (Google, link previews and AI
 * readers that don't run the app). Signed-out read: only what any visitor may
 * see. Runs on the server only; in the app the page loads its own list.
 */
export function fetchListingLinksSeo(opts: { swapsOnly?: boolean } = {}) {
  if (typeof window !== "undefined") return Promise.resolve(null);
  return safely(async (): Promise<ListingLinkSeo[]> => {
    let q = supabase
      .from("listings")
      .select("id, title, price, open_to_swaps, type, mileage, photos")
      .eq("status", "active")
      .order("created_at", { ascending: false })
      .limit(48);
    if (opts.swapsOnly) q = q.eq("open_to_swaps", true).eq("type", "car");
    const { data } = await q;
    return (data ?? [])
      .filter((l) => !/\bqa test\b/i.test(l.title))
      .map((l) => ({
        id: l.id,
        title: l.title,
        price: l.price,
        open_to_swaps: l.open_to_swaps,
        type: l.type,
        mileage: l.mileage,
        photo: l.photos?.[0] ?? null,
      }));
  });
}
