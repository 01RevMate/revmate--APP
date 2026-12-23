import { supabase } from "@/integrations/supabase/client";
import { CAR_MAKES } from "@/lib/carLogos";

/**
 * "Used <make> <model> for sale" pages for Google: real live RevMate adverts
 * for one make (and model), readable without an account. A page with no live
 * adverts is kept out of search results so Google never sees thin pages.
 */
export const slugify = (text: string) =>
  text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);

/** The proper make name for a slug ("land-rover" → "Land Rover"), if known. */
export function makeFromSlug(slug: string): string | null {
  const s = slugify(slug);
  return CAR_MAKES.find((m) => slugify(m) === s) ?? null;
}

export function forSalePath(make: string, model?: string | null) {
  return model
    ? `/cars-for-sale/${slugify(make)}/${slugify(model)}`
    : `/cars-for-sale/${slugify(make)}`;
}

export type MakeModelAdvert = {
  id: string;
  title: string;
  price: number | null;
  mileage: number | null;
  year: number | null;
  photo: string | null;
  open_to_swaps: boolean;
  model: string | null;
};

const isTest = (t: string) => /\bQA\b|TEST ONLY|DO NOT APPROVE/i.test(t);

/** Words of a slug as a loose match ("3-series" → "3*series"; * is PostgREST's %). */
const likeOf = (slug: string) => slug.replace(/[^a-z0-9]+/gi, "*");

export async function fetchMakeModelAdverts(
  make: string,
  modelSlug?: string,
): Promise<MakeModelAdvert[]> {
  const m = likeOf(slugify(make));
  let q = supabase
    .from("listings")
    .select("id, title, price, mileage, year, photos, open_to_swaps, make, model")
    .eq("status", "active")
    .eq("type", "car")
    .order("created_at", { ascending: false })
    .limit(60);
  const byMake = `or(make.ilike.${m},title.ilike.${m}*)`;
  if (modelSlug) {
    const md = likeOf(slugify(modelSlug));
    // One filter: (make matches) AND (model matches).
    q = q.or(`and(${byMake},or(model.ilike.${md}*,title.ilike.*${md}*))`);
  } else {
    q = q.or(`make.ilike.${m},title.ilike.${m}*`);
  }
  const { data, error } = await q;
  if (error) return [];
  return (data ?? [])
    .filter((l) => !isTest(l.title))
    .map((l) => ({
      id: l.id,
      title: l.title,
      price: l.price,
      mileage: l.mileage,
      year: l.year,
      photo: l.photos?.[0] ?? null,
      open_to_swaps: l.open_to_swaps,
      model: l.model ?? modelFromTitle(l.title, make),
    }));
}

/** "BMW 320d M Sport" with make "BMW" → "320d". Used for the model chips. */
export function modelFromTitle(title: string, make: string): string | null {
  const rest = title.trim().slice(make.length).trim();
  if (!title.toLowerCase().startsWith(make.toLowerCase()) || !rest) return null;
  return rest.split(/\s+/)[0]?.replace(/[()]/g, "") || null;
}

/** Makes and models with live adverts, for the sitemap. Signed-out read. */
export async function fetchForSalePaths(): Promise<string[]> {
  const { data } = await supabase
    .from("listings")
    .select("title, make, model")
    .eq("status", "active")
    .eq("type", "car")
    .limit(2000);
  const paths = new Set<string>();
  for (const l of data ?? []) {
    if (isTest(l.title)) continue;
    const make =
      (l.make && makeFromSlug(l.make)) ??
      CAR_MAKES.find((mk) => l.title.toLowerCase().startsWith(`${mk.toLowerCase()} `));
    if (!make) continue;
    paths.add(forSalePath(make));
    const model = l.model ?? modelFromTitle(l.title, make);
    if (model) paths.add(forSalePath(make, model));
  }
  return [...paths];
}
