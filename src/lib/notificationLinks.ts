// Where tapping a notification should take you. Shared by the in-app list and
// the phone-push opener (/n/$id) so both land on the exact same page.

export type NotificationLinkInput = {
  kind: string;
  action_url: string | null;
  post_id: string | null;
  garage_car_id?: string | null;
  actor?: { username?: string | null } | null;
  community_groups?: { slug?: string | null } | null;
};

const handle = (u?: string | null) => (u ?? "").replace(/^@+/, "").trim();

/** Only same-site paths are followed, so a stored link can never send someone off RevMate. */
export function safeAppPath(url: string | null | undefined): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (trimmed.startsWith("https://revmate.co.uk/"))
    return trimmed.slice("https://revmate.co.uk".length);
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) return null;
  return trimmed;
}

export function notificationHref(n: NotificationLinkInput): string {
  // Lendawatt: open the right side of the requests list, not the "find a charge" tab.
  if (n.kind === "charge_request") return "/ev-chargers/community?tab=requests&group=hosting";
  if (n.kind === "charge_update") return "/ev-chargers/community?tab=requests&group=driver";

  // Admin app updates may point at an outside page (e.g. the App Store).
  if (n.kind === "app_update" && n.action_url?.startsWith("https://")) return n.action_url;

  const stored = safeAppPath(n.action_url);
  if (stored && stored !== "/") return stored;

  const who = handle(n.actor?.username);
  if (n.kind === "message" && who) return `/messages/${encodeURIComponent(who)}`;
  if (n.post_id) return `/posts/${n.post_id}`;
  if (who && ["friend_request", "friend_accepted", "profile_follow"].includes(n.kind))
    return `/u/${encodeURIComponent(who)}`;
  const slug = n.community_groups?.slug;
  if (slug && ["join_request", "membership"].includes(n.kind)) return `/groups/${slug}`;
  if (n.garage_car_id) return "/garage";
  if (n.kind === "message") return "/messages";
  if (["swap", "swap_update"].includes(n.kind)) return "/swaps";
  if (["offer", "offer_update", "order_update"].includes(n.kind)) return "/orders";
  if (["meet_rsvp", "meet_reminder"].includes(n.kind)) return "/meets";
  if (["mot_reminder", "tax_reminder"].includes(n.kind)) return "/garage";
  return stored ?? "/";
}
