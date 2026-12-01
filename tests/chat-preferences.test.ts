import { describe, expect, test } from "bun:test";
import { isChatHidden, messagesAfterClear } from "../src/lib/chatPreferences";

const msgs = [
  { id: "old", created_at: "2026-12-01T01:00:00.000Z" },
  { id: "new", created_at: "2026-12-01T03:00:00.000Z" },
];

describe("delete chat", () => {
  test("hides messages from before you deleted the chat", () => {
    expect(messagesAfterClear(msgs, "2026-12-01T02:00:00.000Z").map((m) => m.id)).toEqual(["new"]);
  });
  test("keeps everything when the chat was never deleted", () => {
    expect(messagesAfterClear(msgs, null)).toHaveLength(2);
  });
  test("deleted chat stays out of the inbox until a newer message arrives", () => {
    expect(isChatHidden("2026-12-01T01:00:00.000Z", "2026-12-01T02:00:00.000Z")).toBe(true);
    expect(isChatHidden("2026-12-01T03:00:00.000Z", "2026-12-01T02:00:00.000Z")).toBe(false);
  });
});
