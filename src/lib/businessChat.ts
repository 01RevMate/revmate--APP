import { useQuery } from "@tanstack/react-query";
import { looseDb } from "@/lib/looseDb";
import { useAuth } from "@/hooks/useAuth";

export type BusinessChatSide = "customer" | "business";
export type BusinessChat = {
  thread_id: string;
  business_id: string;
  business_name: string;
  business_logo: string | null;
  business_phone: string | null;
  business_email: string | null;
  viewer_side: BusinessChatSide;
  customer_name: string | null;
  customer_avatar: string | null;
  can_send: boolean;
  blocked_by_me: boolean;
  last_body: string | null;
  last_side: BusinessChatSide | null;
  last_at: string;
  unread_count: number;
};
export type BusinessMessage = {
  id: string;
  body: string;
  sent_as: BusinessChatSide;
  mine: boolean;
  created_at: string;
  read_at: string | null;
};
export const BUSINESS_CHAT_PAGE = 60;
export const businessInboxKey = (uid: string | undefined) => ["business-chat-inbox", uid];
export const businessThreadKey = (uid: string | undefined, id: string) => [
  "business-chat-thread",
  uid,
  id,
];
export const businessMessagesKey = (uid: string | undefined, id: string) => [
  "business-chat-messages",
  uid,
  id,
];

export function useBusinessChatReady() {
  const { data } = useQuery({
    queryKey: ["feature", "business-chat"],
    queryFn: async () => {
      const { data, error } = await looseDb.rpc("business_chat_ready");
      return !error && data === true;
    },
    staleTime: 5 * 60_000,
    retry: false,
  });
  return data === true;
}
export function useBusinessChatInbox(ready: boolean) {
  const { user } = useAuth();
  return useQuery({
    queryKey: businessInboxKey(user?.id),
    enabled: ready && !!user,
    queryFn: () => fetchBusinessChatInbox(),
    refetchInterval: 15_000,
  });
}
export async function fetchBusinessChatInbox(thread?: string): Promise<BusinessChat[]> {
  const { data, error } = await looseDb.rpc("business_chat_inbox", { p_thread: thread ?? null });
  if (error) throw new Error(error.message);
  return Array.isArray(data) ? (data as BusinessChat[]) : [];
}
export async function startBusinessChat(business: string): Promise<string> {
  const { data, error } = await looseDb.rpc("start_business_chat", { p_business: business });
  if (error) throw new Error(error.message);
  if (typeof data !== "string") throw new Error("Couldn't open the business chat");
  return data;
}
export async function fetchBusinessMessages(
  thread: string,
  before?: { id: string; created_at: string } | null,
): Promise<BusinessMessage[]> {
  const { data, error } = await looseDb.rpc("business_chat_messages", {
    p_thread: thread,
    p_before: before?.created_at ?? null,
    p_before_id: before?.id ?? null,
    p_limit: BUSINESS_CHAT_PAGE,
  });
  if (error) throw new Error(error.message);
  return Array.isArray(data) ? (data as BusinessMessage[]) : [];
}
export async function sendBusinessMessage(thread: string, body: string, requestId: string) {
  const { data, error } = await looseDb.rpc("send_business_chat_message", {
    p_thread: thread,
    p_body: body,
    p_request: requestId,
  });
  if (error) throw new Error(error.message);
  if (typeof data !== "string" || !data)
    throw new Error("Message was not confirmed. Tap send to retry.");
  return data;
}
export async function markBusinessRead(thread: string, seen: string) {
  const { error } = await looseDb.rpc("mark_business_chat_read", {
    p_thread: thread,
    p_seen: seen,
  });
  if (error) throw new Error(error.message);
}
export async function setBusinessChatBlocked(thread: string, blocked: boolean) {
  const { error } = await looseDb.rpc("set_business_chat_blocked", {
    p_thread: thread,
    p_blocked: blocked,
  });
  if (error) throw new Error(error.message);
}
export async function fetchBusinessChatUnread(): Promise<number> {
  // Before enabling the feature, do not disturb the existing personal badge.
  try {
    const { data, error } = await looseDb.rpc("business_chat_unread_count");
    return error ? 0 : Math.max(0, Number(data) || 0);
  } catch {
    return 0;
  }
}
