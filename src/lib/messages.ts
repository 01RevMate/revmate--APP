import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { cleanImage, validateImageFile } from "@/lib/uploads";
import { isChatHidden, type ChatPreference } from "@/lib/chatPreferences";

export type Conversation = Tables<"conversations">;
export type Message = Tables<"messages">;

export type ConversationWithProfile = Conversation & {
  otherUser: Pick<Tables<"profiles">, "user_id" | "username" | "avatar_url">;
  lastMessage:
    | (Pick<Message, "body" | "created_at" | "sender_id" | "read_at"> & {
        image_path: string | null;
      })
    | null;
  unreadCount: number;
  muted: boolean;
};

// user_a/user_b must always be stored sorted so a pair can't create two rows.
function sortedPair(userIdA: string, userIdB: string): [string, string] {
  return userIdA < userIdB ? [userIdA, userIdB] : [userIdB, userIdA];
}

export async function fetchOrCreateConversation(myId: string, otherId: string): Promise<string> {
  const [userA, userB] = sortedPair(myId, otherId);
  const { data: existing, error: findError } = await supabase
    .from("conversations")
    .select("id")
    .eq("user_a", userA)
    .eq("user_b", userB)
    .maybeSingle();
  if (findError) throw findError;
  if (existing) return existing.id;

  const { data: created, error: createError } = await supabase
    .from("conversations")
    .insert({ user_a: userA, user_b: userB })
    .select("id")
    .single();
  if (createError) throw createError;
  return created.id;
}

export async function fetchConversations(userId: string): Promise<ConversationWithProfile[]> {
  const { data, error } = await supabase
    .from("conversations")
    .select(
      "*, user_a_profile:profiles!conversations_user_a_fkey(user_id, username, avatar_url), user_b_profile:profiles!conversations_user_b_fkey(user_id, username, avatar_url), messages(body, created_at, sender_id, read_at, image_path)",
    )
    .or(`user_a.eq.${userId},user_b.eq.${userId}`)
    .order("created_at", { ascending: false });
  if (error) throw error;
  const prefs = await fetchChatPreferences(userId);

  return (
    data as unknown as (Conversation & {
      user_a_profile: ConversationWithProfile["otherUser"];
      user_b_profile: ConversationWithProfile["otherUser"];
      messages: (Pick<Message, "body" | "created_at" | "sender_id" | "read_at"> & {
        image_path: string | null;
      })[];
    })[]
  )
    .map((c) => {
      const otherUser = c.user_a === userId ? c.user_b_profile : c.user_a_profile;
      const pref = prefs.get(c.id);
      const cleared = pref?.cleared_at ?? null;
      const visible = cleared ? c.messages.filter((m) => m.created_at > cleared) : c.messages;
      const lastMessage = visible.length
        ? visible.slice().sort((a, b) => b.created_at.localeCompare(a.created_at))[0]!
        : null;
      const unreadCount = visible.filter(
        (message) => message.sender_id !== userId && !message.read_at,
      ).length;
      return {
        ...c,
        otherUser,
        lastMessage,
        unreadCount,
        muted: pref?.muted ?? false,
        hidden:
          isChatHidden(lastMessage?.created_at ?? null, cleared) || (!!cleared && !lastMessage),
      };
    })
    .filter((c) => !c.hidden)
    .map(({ hidden: _hidden, ...c }) => c)
    .sort((a, b) =>
      (b.lastMessage?.created_at ?? b.created_at).localeCompare(
        a.lastMessage?.created_at ?? a.created_at,
      ),
    );
}

export type MessageWithSender = Message & {
  image_path: string | null;
  imageUrl: string | null;
  sender: Pick<Tables<"profiles">, "user_id" | "username" | "avatar_url">;
};

export async function fetchMessages(conversationId: string): Promise<MessageWithSender[]> {
  const { data, error } = await supabase
    .from("messages")
    .select("*, sender:profiles!messages_sender_id_fkey(user_id, username, avatar_url)")
    .eq("conversation_id", conversationId)
    .order("created_at", { ascending: true });
  if (error) throw error;
  const rows = data as unknown as Omit<MessageWithSender, "imageUrl">[];
  const imagePaths = rows.flatMap((message) => (message.image_path ? [message.image_path] : []));
  const signedUrls = new Map<string, string>();
  if (imagePaths.length > 0) {
    const { data: signed, error: signedError } = await supabase.storage
      .from("message-images")
      .createSignedUrls(imagePaths, 3600);
    if (signedError) throw signedError;
    signed?.forEach((item) => {
      if (item.path && item.signedUrl) signedUrls.set(item.path, item.signedUrl);
    });
  }
  return rows.map((message) => ({
    ...message,
    imageUrl: message.image_path ? (signedUrls.get(message.image_path) ?? null) : null,
  }));
}

export async function sendMessage(
  conversationId: string,
  senderId: string,
  body: string,
  imagePath?: string,
) {
  const { error } = await supabase.from("messages").insert({
    conversation_id: conversationId,
    sender_id: senderId,
    body,
    image_path: imagePath ?? null,
  });
  if (error) throw error;
}

/** Messages sent to me that I haven't opened. RLS limits this to my own conversations. */
export async function fetchUnreadMessageCount(userId: string): Promise<number> {
  const { count, error } = await supabase
    .from("messages")
    .select("id", { count: "exact", head: true })
    .neq("sender_id", userId)
    .is("read_at", null);
  if (error) throw error;
  return count ?? 0;
}

export async function markConversationRead(conversationId: string, userId: string) {
  const { error } = await supabase
    .from("messages")
    .update({ read_at: new Date().toISOString() })
    .eq("conversation_id", conversationId)
    .neq("sender_id", userId)
    .is("read_at", null);
  if (error) throw error;
}

export async function uploadMessageImage(
  conversationId: string,
  userId: string,
  file: File,
): Promise<string> {
  const problem = validateImageFile(file);
  if (problem) throw new Error(problem);
  const clean = await cleanImage(file); // no location or camera details
  const ext = clean.type.split("/")[1]?.replace("jpeg", "jpg") || "jpg";
  const path = `${userId}/${conversationId}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage
    .from("message-images")
    .upload(path, clean, { contentType: clean.type });
  if (error) throw error;
  return path;
}

export async function removeMessageImage(path: string) {
  const { error } = await supabase.storage.from("message-images").remove([path]);
  if (error) throw error;
}

/** My own chat settings, keyed by conversation. RLS limits rows to mine. */
export async function fetchChatPreferences(userId: string): Promise<Map<string, ChatPreference>> {
  const { data, error } = await supabase
    .from("conversation_preferences")
    .select("conversation_id, muted, cleared_at")
    .eq("user_id", userId);
  if (error) return new Map();
  return new Map(
    data.map((row) => [row.conversation_id, { muted: row.muted, cleared_at: row.cleared_at }]),
  );
}

export async function setChatMuted(conversationId: string, userId: string, muted: boolean) {
  const { error } = await supabase.from("conversation_preferences").upsert(
    {
      user_id: userId,
      conversation_id: conversationId,
      muted,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id,conversation_id" },
  );
  if (error) throw error;
}

/** Deletes the chat for me only: marks it read and hides everything sent so far. */
export async function deleteChatForMe(conversationId: string, userId: string) {
  await markConversationRead(conversationId, userId);
  const now = new Date().toISOString();
  const { error } = await supabase
    .from("conversation_preferences")
    .upsert(
      { user_id: userId, conversation_id: conversationId, cleared_at: now, updated_at: now },
      { onConflict: "user_id,conversation_id" },
    );
  if (error) throw error;
}

/** Unsend one of my own messages for both people. */
export async function unsendMessage(messageId: string, imagePath: string | null) {
  const { error } = await supabase.from("messages").delete().eq("id", messageId);
  if (error) throw error;
  if (imagePath) void removeMessageImage(imagePath).catch(() => undefined);
}
