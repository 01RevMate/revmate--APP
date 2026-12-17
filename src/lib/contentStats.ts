import { looseDb } from "@/lib/looseDb";

// How a member's own post or advert is doing. Shares and visits from shared
// links are counted by the 0097 SQL; until that runs these calls fail quietly
// and the stats sheet shows only the numbers the app already has.

export type ContentKind = "post" | "listing";

export type ContentStats = {
  people_reached?: number;
  people?: number;
  views_7d?: number;
  daily?: { day: string; views: number }[];
  feed_reach?: number;
  shares?: number;
  own_shares?: number;
  link_visits?: number;
};

const UUID = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
const LINK_PATH = new RegExp(`^/(posts|marketplace)/(${UUID})/?$`, "i");

/** "/marketplace/<id>" → listing, "/posts/<id>" → post; anything else → null. */
export function sharedLinkTarget(pathname: string): { kind: ContentKind; id: string } | null {
  const m = LINK_PATH.exec(pathname);
  if (!m) return null;
  const [, section = "", id = ""] = m;
  return { kind: section.toLowerCase() === "posts" ? "post" : "listing", id: id.toLowerCase() };
}

/** Records that the signed-in member shared this (once a day per member). */
export function recordShare(kind: ContentKind, id: string) {
  void looseDb.rpc("record_content_share", { p_kind: kind, p_target: id }).then(() => undefined);
}

/** Counts a visit that arrived through a shared link to a post or advert. */
export function recordLinkVisit(kind: ContentKind, id: string) {
  void looseDb
    .rpc("record_content_link_visit", { p_kind: kind, p_target: id })
    .then(() => undefined);
}

/** The owner's numbers, or null when the SQL hasn't run or it isn't theirs. */
export async function fetchContentStats(
  kind: ContentKind,
  id: string,
): Promise<ContentStats | null> {
  const { data, error } = await looseDb.rpc("my_content_stats", { p_kind: kind, p_target: id });
  if (error || !data || typeof data !== "object") return null;
  return data as ContentStats;
}

/** Total shares including the owner's own, for the headline number. */
export function totalShares(stats: ContentStats | null): number | null {
  if (!stats || stats.shares == null) return null;
  return stats.shares + (stats.own_shares ?? 0);
}

/** "1,234" / "12.3k" — short enough for a stat tile. */
export function compactCount(n: number): string {
  if (n < 10_000) return n.toLocaleString("en-GB");
  if (n < 1_000_000) return `${(n / 1000).toFixed(n < 100_000 ? 1 : 0).replace(/\.0$/, "")}k`;
  return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, "")}m`;
}
