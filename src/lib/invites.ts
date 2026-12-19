import { useQuery } from "@tanstack/react-query";
import { looseDb } from "@/lib/looseDb";
import { PRIMARY_ORIGIN } from "@/lib/siteDomains";

// Invite friends (0101_invites.sql): every member has a personal link,
// revmate.co.uk/i/<username>. The page remembers the inviter on this device;
// after the new member joins, their app claims the invite once.

const KEY = "revmate-invited-by";

/** "@jordan" or "jordan" → "jordan", or null if it isn't a possible username. */
export function cleanInviter(raw: string | null | undefined): string | null {
  const handle = (raw ?? "").trim().replace(/^@/, "");
  return /^[A-Za-z0-9_.]{3,30}$/.test(handle) ? handle.toLowerCase() : null;
}

export function inviteUrl(username: string) {
  return `${PRIMARY_ORIGIN}/i/${encodeURIComponent(username.replace(/^@/, ""))}`;
}

export function inviteShareText(username: string) {
  return `I'm on RevMate, the free UK car app: buy, sell and swap cars, cheap fuel, meets and more. Join me: ${inviteUrl(username)}`;
}

export function rememberInviter(username: string) {
  const handle = cleanInviter(username);
  if (!handle) return;
  try {
    // The first invite wins, as long as it's fresh (a week).
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "null") as {
      h: string;
      t: number;
    } | null;
    if (saved && Date.now() - saved.t < 7 * 86_400_000) return;
    localStorage.setItem(KEY, JSON.stringify({ h: handle, t: Date.now() }));
  } catch {
    /* private mode: nothing to remember */
  }
}

function pendingInviter(): string | null {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "null") as {
      h: string;
      t: number;
    } | null;
    if (!saved || Date.now() - saved.t > 14 * 86_400_000) return null;
    return cleanInviter(saved.h);
  } catch {
    return null;
  }
}

function forgetInviter() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}

/**
 * Called once a member is signed in. The database only accepts it for a brand
 * new account, so an existing member opening an invite link changes nothing.
 */
export async function claimPendingInvite(myUsername: string | null | undefined) {
  const handle = pendingInviter();
  if (!handle) return;
  if (cleanInviter(myUsername) === handle) return forgetInviter();
  const { error } = await looseDb.rpc("claim_invite", { p_inviter: handle });
  // Keep it for next time only if the SQL hasn't run yet.
  if (!error || !/claim_invite|does not exist|PGRST202|schema cache/i.test(error.message)) {
    forgetInviter();
  }
}

export type MyInvites = {
  joined: number;
  recent: { username: string; avatar_url: string | null }[];
};

export function useMyInvites(enabled: boolean) {
  return useQuery({
    queryKey: ["my-invites"],
    enabled,
    retry: false,
    queryFn: async (): Promise<MyInvites | null> => {
      const { data, error } = await looseDb.rpc("my_invites");
      if (error) return null;
      return data as MyInvites;
    },
  });
}

export type TopInviter = { username: string; avatar_url: string | null; joined: number };

export async function fetchTopInviters(days: number): Promise<TopInviter[] | null> {
  const { data, error } = await looseDb.rpc("admin_top_inviters", { p_days: days });
  if (error) return null;
  return data as TopInviter[];
}
