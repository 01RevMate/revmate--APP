import { useQuery } from "@tanstack/react-query";
import { looseDb } from "@/lib/looseDb";

/**
 * Breaking cars (0113): one advert for the car, with its parts listed under
 * it. The seller ticks parts off as Reserved or Sold. Everything here fails
 * quietly (or stays hidden) until the SQL has run.
 */
export type PartStatus = "available" | "reserved" | "sold";
export type BreakerPart = {
  id: string;
  listing_id: string;
  name: string;
  details: string | null;
  price: number | null;
  status: PartStatus;
  sort: number;
  sold_at: string | null;
};
export type DraftPart = { name: string; details: string | null; price: number | null };

export const PART_STATUS_INFO: Record<PartStatus, { label: string; tone: string }> = {
  available: {
    label: "Available",
    tone: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400",
  },
  reserved: { label: "Reserved", tone: "bg-amber-500/15 text-amber-700 dark:text-amber-400" },
  sold: { label: "Sold", tone: "bg-muted text-muted-foreground" },
};

// ---------- Reading a pasted parts list ----------

const PRICE = /£\s?(\d{1,3}(?:,\d{3})+|\d+)(?:\.(\d{1,2}))?\s*(k)?\b/i;
const HEADER =
  /\b(breaking|breakin|for parts|parts available|all parts|message me|pm me|dm me|collection only|can post|ono)\b/i;

function readPrice(text: string): number | null {
  const m = text.match(PRICE);
  if (!m) return null;
  let n = Number(m[1]!.replace(/,/g, "") + (m[2] ? `.${m[2]}` : ""));
  if (m[3]) n *= 1000;
  return Number.isFinite(n) && n <= 1_000_000 ? n : null;
}
const isPriceOnly = (line: string) =>
  line
    .replace(PRICE, "")
    .replace(/\b(ono|each|pair|the lot)\b/gi, "")
    .replace(/[\s.,\-–:]/g, "") === "";
const tidy = (s: string) =>
  s
    .replace(PRICE, "")
    .replace(/\bo\.?n\.?o\.?\b/gi, "")
    .replace(/\beach\b/gi, "(each)")
    .replace(/\s*[-–:|]\s*$/, "")
    .replace(/\s+/g, " ")
    .trim();

/**
 * Turns a Facebook-style list into parts. Understands both
 *   "Venom450 turbo\n£1150"   (name, then the price on its own line)
 *   "Venom450 turbo £1150"    (one part per line)
 * A block of several lines ending in a price becomes one part with the extra
 * lines as details (e.g. an engine and its spec). Header lines like
 * "S3 BREAKING" are kept out and returned as a title suggestion.
 */
export function parsePartsList(text: string): { title: string | null; parts: DraftPart[] } {
  let title: string | null = null;
  const parts: DraftPart[] = [];
  const blocks = text
    .replace(/\r/g, "")
    .split(/\n\s*\n/)
    .map((b) =>
      b
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean),
    )
    .filter((b) => b.length);

  for (const block of blocks) {
    const lines = [...block];
    // Header lines at the top of a block ("BIG BUILD S3 BREAKING").
    while (lines.length && HEADER.test(lines[0]!) && readPrice(lines[0]!) == null) {
      title ??= lines[0]!.slice(0, 80);
      lines.shift();
    }
    if (!lines.length) continue;
    const priced = lines.filter((l) => readPrice(l) != null && !isPriceOnly(l));
    if (priced.length >= 2 || (priced.length === 1 && lines.length === 1)) {
      // One part per line: "Turbo £1150".
      for (const l of lines) {
        const name = tidy(l);
        if (name) parts.push({ name: name.slice(0, 80), details: null, price: readPrice(l) });
      }
      continue;
    }
    // Name (and details) then a price line, possibly several in one block.
    let pending: string[] = [];
    for (const l of lines) {
      if (isPriceOnly(l)) {
        if (pending.length) parts.push(toPart(pending, readPrice(l)));
        pending = [];
      } else {
        pending.push(l);
      }
    }
    if (pending.length) parts.push(toPart(pending, null));
  }
  return { title, parts: parts.filter((p) => p.name).slice(0, 150) };
}

function toPart(lines: string[], price: number | null): DraftPart {
  const [first, ...rest] = lines.map(tidy).filter(Boolean);
  const name = (first ?? "").slice(0, 80);
  const details = rest.join(", ").slice(0, 500) || null;
  return { name, details, price: price ?? readPrice(lines.join(" ")) };
}

// ---------- Totals for the seller's tracker ----------

export function partsTotals(parts: Pick<BreakerPart, "price" | "status">[]) {
  const sum = (s: PartStatus[]) =>
    parts.filter((p) => s.includes(p.status)).reduce((t, p) => t + Number(p.price ?? 0), 0);
  return {
    total: parts.length,
    sold: parts.filter((p) => p.status === "sold").length,
    left: parts.filter((p) => p.status !== "sold").length,
    soldValue: sum(["sold"]),
    leftValue: sum(["available", "reserved"]),
    from: parts
      .filter((p) => p.status !== "sold" && p.price != null)
      .reduce<number | null>(
        (m, p) => (m == null ? Number(p.price) : Math.min(m, Number(p.price))),
        null,
      ),
  };
}

export const isBreaking = (l: object) => (l as { breaking?: boolean }).breaking === true;

// ---------- Database ----------

/** True once the 0113 SQL has run. */
export function useBreakingFeature(): boolean {
  const { data } = useQuery({
    queryKey: ["feature", "breaking"],
    queryFn: async () => !(await looseDb.from("breaker_parts").select("id").limit(1)).error,
    staleTime: Infinity,
    retry: false,
  });
  return data === true;
}

export async function fetchBreakerParts(listingId: string): Promise<BreakerPart[]> {
  const { data, error } = await looseDb
    .from("breaker_parts")
    .select("id, listing_id, name, details, price, status, sort, sold_at")
    .eq("listing_id", listingId)
    .order("sort")
    .order("created_at");
  if (error) return [];
  return (data ?? []) as BreakerPart[];
}

/** Parts left and the cheapest, for advert cards. One query for many adverts. */
export async function fetchPartsSummaries(listingIds: string[]) {
  const out = new Map<string, ReturnType<typeof partsTotals>>();
  if (!listingIds.length) return out;
  const { data, error } = await looseDb
    .from("breaker_parts")
    .select("listing_id, price, status")
    .in("listing_id", listingIds.slice(0, 200));
  if (error) return out;
  const by = new Map<string, Pick<BreakerPart, "price" | "status">[]>();
  for (const p of (data ?? []) as BreakerPart[]) {
    by.set(p.listing_id, [...(by.get(p.listing_id) ?? []), p]);
  }
  for (const [id, parts] of by) out.set(id, partsTotals(parts));
  return out;
}

export async function addBreakerParts(listingId: string, parts: DraftPart[], startSort = 0) {
  if (!parts.length) return;
  const { error } = await looseDb.from("breaker_parts").insert(
    parts.map((p, i) => ({
      listing_id: listingId,
      name: p.name.trim().slice(0, 80),
      details: p.details?.trim().slice(0, 500) || null,
      price: p.price,
      sort: startSort + i,
    })),
  );
  if (error) throw error;
}

export async function updateBreakerPart(
  id: string,
  patch: Partial<Pick<BreakerPart, "name" | "details" | "price" | "status">>,
) {
  const { error } = await looseDb.from("breaker_parts").update(patch).eq("id", id);
  if (error) throw error;
}

export async function deleteBreakerPart(id: string) {
  const { error } = await looseDb.from("breaker_parts").delete().eq("id", id);
  if (error) throw error;
}
