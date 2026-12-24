import { supabase } from "@/integrations/supabase/client";
import { looseDb } from "@/lib/looseDb";
import type { Tables } from "@/integrations/supabase/types";

export type ReportReason = Tables<"post_reports">["reason"];
export type PostReport = Tables<"post_reports">;
export type ProtectedTerm = Tables<"protected_post_terms">;

export type ReportWithContext = PostReport & {
  reporter: Pick<Tables<"profiles">, "username" | "avatar_url"> | null;
  reported_profile: Pick<
    Tables<"profiles">,
    "username" | "avatar_url" | "account_status" | "role"
  > | null;
  posts: Pick<Tables<"posts">, "id" | "body" | "user_id" | "created_at"> | null;
};

export type ModeratedProfile = Pick<
  Tables<"profiles">,
  | "user_id"
  | "username"
  | "avatar_url"
  | "role"
  | "account_status"
  | "moderation_note"
  | "moderated_at"
  | "created_at"
  | "last_active_on"
>;

export type BlockedProfile = {
  id: string;
  created_at: string;
  blocked_id: string;
  blocked_profile: Pick<Tables<"profiles">, "user_id" | "username" | "avatar_url"> | null;
};

export async function reportPost(
  postId: string,
  reporterId: string,
  reason: ReportReason,
  details: string,
) {
  // reported_user_id is filled in by a database trigger from the reported
  // post, so it is deliberately omitted here.
  const { error } = await supabase.from("post_reports").insert({
    post_id: postId,
    reporter_id: reporterId,
    reason,
    details: details.trim(),
  } as never);
  if (error) throw error;
}

export async function fetchBlock(blockerId: string, blockedId: string) {
  const { data, error } = await supabase
    .from("user_blocks")
    .select("id")
    .eq("blocker_id", blockerId)
    .eq("blocked_id", blockedId)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function blockProfile(blockerId: string, blockedId: string) {
  const { error } = await supabase
    .from("user_blocks")
    .insert({ blocker_id: blockerId, blocked_id: blockedId });
  if (error) throw error;
}

export async function unblockProfile(blockerId: string, blockedId: string) {
  const { error } = await supabase
    .from("user_blocks")
    .delete()
    .eq("blocker_id", blockerId)
    .eq("blocked_id", blockedId);
  if (error) throw error;
}

export async function fetchBlockedProfiles(blockerId: string): Promise<BlockedProfile[]> {
  const { data, error } = await supabase
    .from("user_blocks")
    .select(
      "id, created_at, blocked_id, blocked_profile:profiles!user_blocks_blocked_id_fkey(user_id, username, avatar_url)",
    )
    .eq("blocker_id", blockerId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data as unknown as BlockedProfile[];
}

export async function fetchAdminReports(): Promise<ReportWithContext[]> {
  const { data, error } = await supabase
    .from("post_reports")
    .select(
      "*, reporter:profiles!post_reports_reporter_id_fkey(username, avatar_url), reported_profile:profiles!post_reports_reported_user_id_fkey(username, avatar_url, account_status, role), posts(id, body, user_id, created_at)",
    )
    .order("created_at", { ascending: false })
    .limit(500);
  if (error) throw error;
  return data as unknown as ReportWithContext[];
}

export async function fetchAdminProfiles(): Promise<ModeratedProfile[]> {
  const { data, error } = await supabase
    .from("profiles")
    .select(
      "user_id, username, avatar_url, role, account_status, moderation_note, moderated_at, created_at, last_active_on",
    )
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data;
}

export async function fetchGarageOwnerIds(): Promise<Set<string>> {
  const { data, error } = await supabase.from("garage_cars").select("user_id");
  if (error) throw error;
  return new Set(data.map((row) => row.user_id));
}

/**
 * Admin only: deletes someone's post for good. The reason is kept as an
 * actioned report (post_reports.post_id is set to null when the post goes),
 * so it stays in Admin → Reports → All reports, and any open reports on the
 * post are closed as actioned first.
 */
export async function removePostAsAdmin(
  postId: string,
  adminId: string,
  reason: ReportReason,
  note: string,
) {
  const { error: logError } = await supabase.from("post_reports").insert({
    post_id: postId,
    reporter_id: adminId,
    reason,
    details: `Removed by admin: ${note.trim()}`.slice(0, 1000),
  } as never);
  // 23505: this admin already reported the post; reports can't be edited, so
  // that earlier report stands as the record.
  if (logError && logError.code !== "23505") throw logError;
  const { error: closeError } = await supabase
    .from("post_reports")
    .update({ status: "actioned" })
    .eq("post_id", postId);
  if (closeError) throw closeError;
  const { error } = await supabase.from("posts").delete().eq("id", postId);
  if (error) throw error;
}

export async function reviewReport(id: string, status: "dismissed" | "actioned") {
  const { error } = await supabase.from("post_reports").update({ status }).eq("id", id);
  if (error) throw error;
}

export async function updateAccountAccess(
  userId: string,
  accountStatus: Tables<"profiles">["account_status"],
  moderationNote: string,
) {
  const { error } = await supabase
    .from("profiles")
    .update({ account_status: accountStatus, moderation_note: moderationNote.trim() || null })
    .eq("user_id", userId);
  if (error) throw error;
}

export async function updateProfileRole(userId: string, role: "user" | "admin") {
  const { error } = await supabase.from("profiles").update({ role }).eq("user_id", userId);
  if (error) throw error;
}

export async function fetchProtectedTerms(): Promise<ProtectedTerm[]> {
  const { data, error } = await supabase
    .from("protected_post_terms")
    .select("*")
    .order("term", { ascending: true });
  if (error) throw error;
  return data;
}

export async function addProtectedTerm(
  adminId: string,
  term: string,
  matchType: "word" | "phrase",
) {
  const { error } = await supabase.from("protected_post_terms").insert({
    created_by: adminId,
    term: term.trim().toLowerCase(),
    match_type: matchType,
  });
  if (error) throw error;
}

export async function setProtectedTermActive(id: string, active: boolean) {
  const { error } = await supabase.from("protected_post_terms").update({ active }).eq("id", id);
  if (error) throw error;
}

export async function deleteProtectedTerm(id: string) {
  const { error } = await supabase.from("protected_post_terms").delete().eq("id", id);
  if (error) throw error;
}

/** Permanently deletes a removed or banned member (admins only; needs SQL 0096). */
export async function adminDeleteAccount(userId: string) {
  const { error } = await looseDb.rpc("admin_delete_account", { p_member: userId });
  if (error) throw error;
}

export type PushStatus = { devices: number; lastAdded: string };

/**
 * Who has phone notifications on, by member. Null until SQL 0096 has run,
 * so the admin page can say so instead of showing everyone as "off".
 */
export async function fetchAdminPushStatus(): Promise<Map<string, PushStatus> | null> {
  const { data, error } = await looseDb.rpc("admin_push_status");
  if (error) return null;
  const rows = (data ?? []) as { member_id: string; devices: number; last_added: string }[];
  return new Map(rows.map((r) => [r.member_id, { devices: r.devices, lastAdded: r.last_added }]));
}

/* ---------- Profiles, comments and stories (SQL 0117) ---------- */

export type ReportTarget = "profile" | "comment" | "story";

export const REASON_LABELS: Record<ReportReason, string> = {
  spam: "Spam",
  scam: "Scam or suspicious offer",
  sexual_spam: "Sexual spam or adult promotion",
  harassment: "Harassment or bullying",
  hate: "Hate speech",
  dangerous: "Dangerous advice or behaviour",
  off_topic: "Posted in the wrong place",
  other: "Something else",
};

const looseRpc = supabase.rpc.bind(supabase) as unknown as (
  fn: string,
  args?: Record<string, unknown>,
) => Promise<{ data: unknown; error: { message: string; code?: string } | null }>;

/** The database works out who is being reported and checks you can see it. */
export async function reportContent(
  type: ReportTarget,
  id: string,
  reason: ReportReason,
  details: string,
): Promise<"reported" | "already"> {
  const { data, error } = await looseRpc("report_content", {
    p_type: type,
    p_id: id,
    p_reason: reason,
    p_details: details.trim().slice(0, 500),
  });
  if (error) {
    if (error.code === "PGRST202" || /report_content/.test(error.message))
      throw new Error("Reporting this isn't available yet. Please try again later.");
    // Hidden, private, ended or removed: the server gives the same answer as missing.
    if (/^Not found$/i.test(error.message.trim()))
      throw new Error(
        "This can't be reported any more. It may have ended, been removed or be private.",
      );
    throw new Error(error.message.replace(/^.*?: /, "") || "Couldn't send the report");
  }
  return data === "already" ? "already" : "reported";
}

export type ContentReport = {
  id: string;
  target_type: ReportTarget;
  target_id: string;
  reason: ReportReason;
  details: string;
  status: "open" | "dismissed" | "actioned";
  created_at: string;
  reporter_username: string | null;
  reported_user_id: string;
  reported_username: string | null;
  reported_status: string | null;
  open_on_person: number;
  item: {
    text?: string;
    /** Profiles: the existing username only. */
    username?: string;
    post_id?: string;
    media_url?: string;
    media_type?: string;
    /** Set instead of any content once the item is no longer public. */
    hidden?: HiddenReason;
  } | null;
};

export type HiddenReason = "ended" | "removed" | "account" | "group" | "private";

/** Why a reported item's preview is hidden from the admin queue. */
export const HIDDEN_LABELS: Record<HiddenReason, string> = {
  ended: "This Pit Stop has ended, so it isn't shown.",
  removed: "The post it was on has been removed or hidden, so it isn't shown.",
  account: "This account is no longer active, so it isn't shown.",
  group: "It's now in a group, so it isn't shown here.",
  private: "The post is no longer public, so it isn't shown.",
};

/** Admins only. Null when the SQL hasn't run yet. */
export async function fetchContentReports(status: string): Promise<ContentReport[] | null> {
  const { data, error } = await looseRpc("admin_content_reports", { p_status: status });
  if (error) return null;
  return (data ?? []) as ContentReport[];
}

export async function reviewContentReport(id: string, status: ContentReport["status"]) {
  const { error } = await looseRpc("admin_review_content_report", { p_id: id, p_status: status });
  if (error) throw new Error(error.message);
}
