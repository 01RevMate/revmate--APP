import { looseDb } from "@/lib/looseDb";

// RevMate Team inbox (0100_team_inbox.sql): admins message one member or a
// group as "RevMate Team"; members reply in one private chat. Everything goes
// through database functions, and members never see which admin wrote.
// Until the SQL has run, these return empty results so nothing breaks.

export const TEAM_CHAT_PATH = "/messages/revmate-team";

export type TeamAudience =
  "everyone" | "not_posted" | "sellers" | "no_garage" | "inactive" | "make";

export const TEAM_AUDIENCES: { id: TeamAudience; label: string; hint: string }[] = [
  { id: "everyone", label: "Everyone", hint: "All active members aged 16+" },
  { id: "not_posted", label: "Haven't posted yet", hint: "No posts and no adverts" },
  { id: "sellers", label: "Sellers", hint: "Have a live advert" },
  { id: "no_garage", label: "No car in garage", hint: "Haven't added a car" },
  { id: "inactive", label: "Not seen in 2 weeks", hint: "Inactive for 14+ days" },
  { id: "make", label: "Owners of a make", hint: "e.g. BMW owners" },
];

export type TeamMessage = {
  id: string;
  from_team: boolean;
  body: string;
  link: string | null;
  created_at: string;
  read_at: string | null;
  sender_username?: string | null;
};

export type TeamThreadSummary = {
  member_id: string;
  username: string;
  avatar_url: string | null;
  last_body: string;
  last_from_team: boolean;
  last_at: string;
  unread: number;
};

export type TeamBroadcast = {
  id: string;
  audience: TeamAudience;
  make: string | null;
  body: string;
  recipients: number;
  created_at: string;
  replies: number;
};

/** The database's own words for the member ("That's 5 group messages…"). */
function fail(error: { message: string }): never {
  throw new Error(error.message);
}

/** True when the Team inbox SQL hasn't run yet (the function doesn't exist). */
export function teamInboxMissing(error: unknown) {
  const message = error instanceof Error ? error.message : String(error ?? "");
  return /team_[a-z_]+|function .* does not exist|PGRST202|schema cache/i.test(message);
}

async function rpc<T>(fn: string, args?: Record<string, unknown>): Promise<T> {
  const { data, error } = await looseDb.rpc(fn, args);
  if (error) fail(error);
  return data as T;
}

/** Oldest first, ready to show as a chat. */
export function chronological<T extends { created_at: string }>(rows: T[] | null | undefined): T[] {
  return [...(rows ?? [])].sort((a, b) => a.created_at.localeCompare(b.created_at));
}

// ---- members

/** null until the Team inbox SQL has run, so the chat stays hidden. */
export async function fetchMyTeamMessages(): Promise<TeamMessage[] | null> {
  try {
    return chronological(await rpc<TeamMessage[]>("team_my_messages"));
  } catch (error) {
    if (teamInboxMissing(error)) return null;
    throw error;
  }
}

export async function fetchMyTeamUnread(): Promise<number> {
  try {
    return (await rpc<number>("team_my_unread")) ?? 0;
  } catch {
    return 0;
  }
}

export const markTeamRead = () => rpc<void>("team_mark_read");
export const replyToTeam = (body: string) => rpc<string>("team_reply", { p_body: body });

export async function fetchTeamGroupMuted(): Promise<boolean> {
  try {
    return (await rpc<boolean>("team_my_preferences")) ?? false;
  } catch {
    return false;
  }
}

export const setTeamGroupMuted = (muted: boolean) =>
  rpc<void>("team_set_mute_group", { p_muted: muted });

// ---- admins

export const fetchTeamInbox = () => rpc<TeamThreadSummary[]>("team_inbox");
export const fetchTeamThread = async (memberId: string) =>
  chronological(await rpc<TeamMessage[]>("team_thread", { p_member: memberId }));
export const fetchRecentBroadcasts = () => rpc<TeamBroadcast[]>("team_recent_broadcasts");

export const countTeamAudience = (audience: TeamAudience, make: string | null) =>
  rpc<number>("team_audience_count", { p_audience: audience, p_make: make });

export const sendTeamGroup = (
  audience: TeamAudience,
  body: string,
  link: string | null,
  make: string | null,
) =>
  rpc<number>("team_send_group", {
    p_audience: audience,
    p_body: body,
    p_link: link,
    p_make: make,
  });

export const sendTeamDirect = (username: string, body: string, link: string | null) =>
  rpc<string>("team_send_direct", { p_username: username, p_body: body, p_link: link });

/** Ready-made buttons for team messages: what the button says and where it goes. */
export const TEAM_LINK_PRESETS: { label: string; link: string }[] = [
  { label: "Sell your car", link: "/sell?car=true" },
  { label: "Swap your car", link: "/sell?swap=true" },
  { label: "Add your car", link: "/garage" },
  { label: "Browse Buy & Sell", link: "/marketplace" },
  { label: "See car swaps", link: "/swaps" },
  { label: "Find car meets", link: "/meets" },
  { label: "Join a group", link: "/groups" },
  { label: "Cheap fuel near you", link: "/fuel-prices" },
  { label: "Find EV chargers", link: "/ev-chargers" },
  { label: "Fix a car problem", link: "/diagnose" },
  { label: "Turn on notifications", link: "/settings" },
];

/** The button text members see: the preset's words, or "Open". */
export function teamLinkLabel(link: string) {
  return TEAM_LINK_PRESETS.find((p) => p.link === link)?.label ?? "Open";
}

/** "/sell" stays, "sell" becomes "/sell", anything outside RevMate is refused. */
export function cleanTeamLink(raw: string): string | null | "invalid" {
  const value = raw.trim();
  if (!value) return null;
  const path = value.replace(/^https?:\/\/(www\.)?revmate\.co\.uk/i, "") || "/";
  const withSlash = path.startsWith("/") ? path : `/${path}`;
  if (withSlash.startsWith("//") || /^\/?[a-z]+:/i.test(path) || withSlash.length > 200)
    return "invalid";
  return withSlash;
}

export function audienceLabel(audience: TeamAudience, make: string | null) {
  if (audience === "make") return `${make ?? "Make"} owners`;
  return TEAM_AUDIENCES.find((a) => a.id === audience)?.label ?? audience;
}
