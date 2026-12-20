import { looseDb } from "@/lib/looseDb";

// Admin → People (0105). Counts and dates only: message text is never read.

export type PersonStats = {
  user_id: string;
  last_sign_in_at: string | null;
  source: string | null;
  campaign: string | null;
  landing: string | null;
  invited_by: string | null;
  garage_cars: number;
  adverts_live: number;
  posts: number;
  chats: number;
  messages_7d: number;
  messages_30d: number;
  messages_total: number;
  last_message_at: string | null;
};

/** null when the SQL hasn't been run yet (the page then shows the basics). */
export async function fetchPeopleStats(): Promise<Map<string, PersonStats> | null> {
  const { data, error } = await looseDb.rpc("admin_people_overview");
  if (error) return null;
  return new Map(((data ?? []) as PersonStats[]).map((r) => [r.user_id, r]));
}

const DAY = 86_400_000;

/** The most recent sign of life we have: app open day, sign-in or message. */
export function lastSeen(
  lastActiveOn: string | null | undefined,
  stats?: PersonStats | null,
): Date | null {
  const times = [
    lastActiveOn ? new Date(`${lastActiveOn}T12:00:00Z`).getTime() : 0,
    stats?.last_sign_in_at ? new Date(stats.last_sign_in_at).getTime() : 0,
    stats?.last_message_at ? new Date(stats.last_message_at).getTime() : 0,
  ].filter((t) => t > 0 && Number.isFinite(t));
  return times.length ? new Date(Math.max(...times)) : null;
}

export type ActivityLevel = "today" | "week" | "month" | "quiet" | "never";

export function activity(
  seen: Date | null,
  now = new Date(),
): { level: ActivityLevel; label: string } {
  if (!seen) return { level: "never", label: "Not active yet" };
  const days = Math.floor((startOfDay(now) - startOfDay(seen)) / DAY);
  if (days <= 0) return { level: "today", label: "Active today" };
  if (days === 1) return { level: "week", label: "Active yesterday" };
  if (days < 7) return { level: "week", label: `Active ${days} days ago` };
  if (days < 30)
    return {
      level: "month",
      label: `Active ${Math.floor(days / 7)} week${days < 14 ? "" : "s"} ago`,
    };
  const months = Math.floor(days / 30);
  return {
    level: "quiet",
    label:
      months < 12
        ? `Last active ${months} month${months === 1 ? "" : "s"} ago`
        : "Last active over a year ago",
  };
}

function startOfDay(d: Date) {
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
}

const SOURCE_NAMES: Record<string, string> = {
  tiktok: "TikTok",
  tt: "TikTok",
  instagram: "Instagram",
  ig: "Instagram",
  facebook: "Facebook",
  fb: "Facebook",
  whatsapp: "WhatsApp",
  wa: "WhatsApp",
  qr: "QR code",
  x: "X",
  twitter: "X",
  google: "Google",
  bing: "Bing",
  snapchat: "Snapchat",
  youtube: "YouTube",
  reddit: "Reddit",
  email: "Email",
  direct: "Direct",
  invite: "Invite",
};

/** "TikTok · swap-free", "Invited by @jo", or null when we don't know. */
export function sourceLabel(stats?: PersonStats | null): string | null {
  if (!stats) return null;
  if (stats.invited_by) return `Invited by ${stats.invited_by.replace(/^@?/, "@")}`;
  const src = stats.source ? (SOURCE_NAMES[stats.source.toLowerCase()] ?? stats.source) : null;
  return [src, stats.campaign].filter(Boolean).join(" · ") || null;
}

export function shortDate(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? null
    : d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}
