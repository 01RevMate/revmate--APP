// Pure helpers for the Activity list: bundling, filters and day sections.
// No data is fetched here; the list keeps its existing query, newest first,
// for the signed-in member only.

export type GroupableNotification = {
  id: string;
  kind: string;
  created_at: string;
  read_at: string | null;
  post_id: string | null;
  garage_car_id?: string | null;
  action_url: string | null;
};

// Kinds that pile up ("liked your post" ×12) and read better as one line.
export const BUNDLED_KINDS = new Set([
  "like",
  "comment_like",
  "car_like",
  "car_follow",
  "profile_follow",
  "repost",
  "meet_rsvp",
]);

export type NotificationGroup<T> = { key: string; items: T[] };

/** Bundle same-kind notifications about the same thing into one entry (unchanged rule). */
export function groupNotifications<T extends GroupableNotification>(
  list: T[],
): NotificationGroup<T>[] {
  const groups = new Map<string, NotificationGroup<T>>();
  for (const n of list) {
    const key = BUNDLED_KINDS.has(n.kind)
      ? `${n.kind}:${n.post_id ?? n.garage_car_id ?? n.action_url ?? ""}:${n.read_at ? "read" : "unread"}`
      : n.id;
    const group = groups.get(key);
    if (group) group.items.push(n);
    else groups.set(key, { key, items: [n] });
  }
  return [...groups.values()];
}

export type Category = "messages" | "marketplace" | "community" | "garage";
export const CATEGORIES: { id: Category; label: string }[] = [
  { id: "messages", label: "Messages" },
  { id: "marketplace", label: "Marketplace" },
  { id: "community", label: "Community" },
  { id: "garage", label: "Garage & updates" },
];

const MESSAGES = new Set(["message", "charge_request", "charge_update"]);
const MARKETPLACE = new Set([
  "offer",
  "offer_update",
  "swap",
  "swap_update",
  "price_drop",
  "search_alert",
  "review_request",
  "order_update",
  "auction_bid",
  "auction_outbid",
  "auction_ended",
  "auction_won",
  "business_update",
  "business_review",
  "business_admin",
]);
const GARAGE = new Set([
  "mot_reminder",
  "tax_reminder",
  "car_like",
  "car_follow",
  "spotted",
  "car_of_week",
  "rank_up",
  "issue_resolved",
  "resolve_prompt",
  "app_update",
  "weekly_recap",
  "badge",
  "challenge",
]);

/** Which filter tab a kind sits under; anything new or unknown is Community. */
export function categoryOf(kind: string): Category {
  if (MESSAGES.has(kind)) return "messages";
  if (MARKETPLACE.has(kind)) return "marketplace";
  if (GARAGE.has(kind)) return "garage";
  return "community";
}

export type Filter = "all" | "unread" | Category;

export function matchesFilter(n: GroupableNotification, f: Filter): boolean {
  if (f === "all") return true;
  if (f === "unread") return !n.read_at;
  return categoryOf(n.kind) === f;
}

export type DaySection = "Today" | "Yesterday" | "Earlier";

// UK calendar days, so "Today" flips at UK midnight wherever the phone thinks it is.
const ukDay = (d: Date) =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/London",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);

export function daySection(createdAt: string, now: Date = new Date()): DaySection {
  const d = new Date(createdAt);
  if (Number.isNaN(d.getTime())) return "Earlier";
  const today = ukDay(now);
  const day = ukDay(d);
  if (day >= today) return "Today";
  const y = new Date(now.getTime());
  // Step back a full UK day (DST-safe: 26h back always lands on yesterday's date or earlier).
  for (let h = 20; h <= 28; h += 1) {
    y.setTime(now.getTime() - h * 3_600_000);
    if (ukDay(y) !== today) break;
  }
  return day === ukDay(y) ? "Yesterday" : "Earlier";
}

/** Groups in display order (newest first), split into day sections; empty sections are left out. */
export function sectionGroups<T extends GroupableNotification>(
  groups: NotificationGroup<T>[],
  now: Date = new Date(),
): { title: DaySection; groups: NotificationGroup<T>[] }[] {
  const order: DaySection[] = ["Today", "Yesterday", "Earlier"];
  const by = new Map<DaySection, NotificationGroup<T>[]>();
  for (const g of groups) {
    const s = daySection(g.items[0]!.created_at, now);
    by.set(s, [...(by.get(s) ?? []), g]);
  }
  return order.filter((t) => by.has(t)).map((title) => ({ title, groups: by.get(title)! }));
}

/** Unread count for the bell: bundles, not raw rows. */
export function unreadBundles<T extends GroupableNotification>(list: T[]): number {
  return groupNotifications(list).filter((g) => !g.items[0]!.read_at).length;
}
