import { looseDb } from "@/lib/looseDb";
import type { Powertrain } from "@/lib/diagnosis";
import type { SearchResult } from "@/lib/businessDiscovery";
import { matchingDeclaredServices } from "@/lib/businessServiceCatalog";

// "Fix a problem" quietly suggests businesses that can fix the fault, but
// only when one genuinely fits: the right kind of business AND it covers the
// member's area (or the whole UK). Otherwise nothing is shown at all.

/** Kinds of business that fix each part of the car. */
const BY_SYSTEM: Record<string, string[]> = {
  engine: ["diagnostics", "garage", "mobile_mechanic", "specialist"],
  electrical: ["auto_electrician", "diagnostics", "garage", "mobile_mechanic"],
  software: ["auto_electrician", "diagnostics", "car_audio"],
  cooling: ["garage", "mobile_mechanic"],
  brakes: ["garage", "mobile_mechanic"],
  gearbox: ["clutch_gearbox", "garage", "specialist"],
  exhaust: ["exhaust_centre", "garage"],
  fuel: ["garage", "mobile_mechanic", "diagnostics"],
  suspension: ["garage", "alignment"],
  steering: ["garage", "alignment"],
  tyres_wheels: ["tyres", "alignment"],
  bodywork: ["bodywork", "smart_repair"],
  audio: ["car_audio"],
};

/** Parts of an electric car an ordinary garage or tyre place can still do. */
const ANY_CAR = new Set(["brakes", "suspension", "steering", "tyres_wheels", "bodywork", "audio"]);

/**
 * The kinds of business that tick the box for this fault, best first.
 * Empty when nothing fits (e.g. "something else"), so nothing is shown.
 */
export function faultCategories(
  system: string,
  powertrain: Powertrain | null,
  stopDriving: boolean,
): string[] {
  const base = BY_SYSTEM[system] ?? [];
  if (!base.length) return [];
  const list =
    powertrain === "electric"
      ? ["ev_specialist", ...(ANY_CAR.has(system) ? base : [])]
      : powertrain === "hybrid"
        ? [...base, "ev_specialist"]
        : base;
  // Not safe to drive: a recovery firm can get it to the garage.
  return [...new Set(stopDriving ? [...list, "recovery"] : list)];
}

export type FaultBusiness = SearchResult & { matchedServices: string[] };

/** Words that show a "make specialist" works on this make. */
function knowsMake(b: Pick<SearchResult, "name" | "description" | "services">, make: string) {
  const m = make.trim().toLowerCase();
  if (!m) return false;
  const text = [b.name, b.description, ...(b.services ?? [])].join(" ").toLowerCase();
  return text.includes(m);
}

/**
 * Keeps only businesses that really fit: the right kind, live near the member
 * (based here, covering the area, or based nearby) or serving the whole UK, and
 * a make specialist only for their make. Best matches first, at most `max`.
 */
export function pickFaultBusinesses(
  rows: SearchResult[],
  opts: {
    categories: string[];
    hasArea: boolean;
    make?: string | null | undefined;
    max?: number;
    system?: string | undefined;
  },
): FaultBusiness[] {
  const wanted = new Set(opts.categories);
  const rank = (b: FaultBusiness) => {
    const locality =
      b.coverage === "based_here"
        ? 0
        : b.coverage === "covers"
          ? 1
          : b.coverage === "based_nearby"
            ? 2
            : 3;
    const primary = opts.categories.indexOf(b.category);
    return (
      locality * 100 +
      (b.matchedServices.length ? 0 : 20) +
      (primary < 0 ? opts.categories.length : primary)
    );
  };
  return rows
    .map((b) => ({
      ...b,
      matchedServices: matchingDeclaredServices(b.services, opts.categories, opts.system),
    }))
    .filter((b) => wanted.has(b.category) || b.matchedServices.length > 0)
    .filter((b) =>
      opts.hasArea
        ? b.coverage === "based_here" ||
          b.coverage === "covers" ||
          b.coverage === "based_nearby" ||
          (b.coverage === "nationwide" && b.serves_nationwide)
        : b.serves_nationwide,
    )
    .filter((b) => b.trust_level !== "caution")
    .filter((b) => b.category !== "specialist" || (!!opts.make && knowsMake(b, opts.make)))
    .sort(
      (a, b) =>
        rank(a) - rank(b) ||
        Number(b.rating_score || 0) - Number(a.rating_score || 0) ||
        a.id.localeCompare(b.id),
    )
    .slice(0, opts.max ?? 3);
}

/** Looks up businesses for the fault; any problem just means none are shown. */
export async function fetchFaultBusinesses(opts: {
  categories: string[];
  area: string | null;
  make?: string | null | undefined;
  system?: string | undefined;
}): Promise<FaultBusiness[]> {
  if (!opts.categories.length) return [];
  const { data, error } = await looseDb.rpc("search_businesses_v2", {
    p_query: null,
    p_categories: opts.categories,
    p_area: opts.area,
    p_all_uk: !opts.area,
    p_min_rating: 0,
    p_trusted_only: false,
    p_open_now: false,
    p_sort: "best",
    p_limit: 30,
    p_offset: 0,
    p_intent: null,
  });
  if (error) throw new Error(error.message);
  if (!Array.isArray(data)) throw new Error("Could not check business coverage");
  return pickFaultBusinesses(data as SearchResult[], {
    categories: opts.categories,
    hasArea: !!opts.area,
    make: opts.make,
    system: opts.system,
  });
}
