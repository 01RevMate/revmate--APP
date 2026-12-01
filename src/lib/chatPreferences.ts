// Per-member chat settings: "Delete chat" hides a conversation and its older
// messages for you only; a newer message brings it back. Muted chats skip
// notifications (enforced in the database trigger).

export type ChatPreference = { muted: boolean; cleared_at: string | null };

/** Messages you should still see after deleting the chat at `clearedAt`. */
export function messagesAfterClear<T extends { created_at: string }>(
  messages: T[],
  clearedAt: string | null | undefined,
): T[] {
  if (!clearedAt) return messages;
  return messages.filter((message) => message.created_at > clearedAt);
}

/** A deleted chat stays out of your inbox until someone sends a newer message. */
export function isChatHidden(
  lastMessageAt: string | null | undefined,
  clearedAt: string | null | undefined,
): boolean {
  if (!clearedAt) return false;
  return !lastMessageAt || lastMessageAt <= clearedAt;
}
