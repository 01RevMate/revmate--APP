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

const ORIGIN = "https://revmate.co.uk";

/**
 * Only same-site paths are followed, so a stored link can never send someone
 * off RevMate. Anything with control characters, whitespace, backslashes
 * (browsers read "/\\evil" as "//evil") or encoded slashes/backslashes in the
 * path is refused rather than "cleaned"; the rest is parsed as a URL against
 * revmate.co.uk and must stay on that origin.
 */
export function safeAppPath(url: string | null | undefined): string | null {
  if (typeof url !== "string" || !url || url.length > 2000) return null;
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u001f\u007f-\u009f\s\\]/.test(url)) return null;
  let path = url;
  if (path.startsWith(`${ORIGIN}/`)) path = path.slice(ORIGIN.length);
  if (!path.startsWith("/") || path.startsWith("//")) return null;
  const rawPath = path.split(/[?#]/)[0]!;
  if (/%(2f|5c|0[0-9a-f]|1[0-9a-f]|7f)/i.test(rawPath)) return null;
  let parsed: URL;
  try {
    parsed = new URL(path, ORIGIN);
  } catch {
    return null;
  }
  if (parsed.origin !== ORIGIN || parsed.pathname.startsWith("//")) return null;
  return parsed.pathname + parsed.search + parsed.hash;
}

// Admin "app update" notices may point at an app store page, and only these.
const UPDATE_HOSTS = new Set(["apps.apple.com", "testflight.apple.com", "play.google.com"]);

/** An app store link from an admin update, or null. Shown with a "leaves RevMate" step first. */
export function externalUpdateLink(
  n: Pick<NotificationLinkInput, "kind" | "action_url">,
): { url: string; host: string } | null {
  if (n.kind !== "app_update" || typeof n.action_url !== "string") return null;
  const raw = n.action_url.trim();
  // eslint-disable-next-line no-control-regex
  if (raw.length > 2000 || /[\u0000-\u001f\u007f-\u009f\s\\]/.test(raw)) return null;
  let u: URL;
  try {
    u = new URL(raw);
  } catch {
    return null;
  }
  if (u.protocol !== "https:" || u.username || u.password || u.port) return null;
  if (!UPDATE_HOSTS.has(u.hostname)) return null;
  return { url: u.href, host: u.hostname };
}

export function notificationHref(n: NotificationLinkInput): string {
  // Lendawatt: open the right side of the requests list, not the "find a charge" tab.
  if (n.kind === "charge_request") return "/ev-chargers/community?tab=requests&group=hosting";
  if (n.kind === "charge_update") return "/ev-chargers/community?tab=requests&group=driver";

  // Outside links (admin app-store updates) never come from here: callers use
  // externalUpdateLink() and show a "leaves RevMate" step. This is in-app only.
  if (n.kind === "app_update" && externalUpdateLink(n)) return "/legal/updates";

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
