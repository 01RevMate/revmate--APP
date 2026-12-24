import { expect, test } from "bun:test";
import { shouldFollowChat } from "../src/lib/chatScroll";

test("a new message only scrolls the chat when it should", () => {
  expect(shouldFollowChat({ opening: true, mine: false, fromEnd: 5000 })).toBe(true);
  expect(shouldFollowChat({ opening: false, mine: true, fromEnd: 5000 })).toBe(true);
  expect(shouldFollowChat({ opening: false, mine: false, fromEnd: 40 })).toBe(true);
  expect(shouldFollowChat({ opening: false, mine: false, fromEnd: 900 })).toBe(false);
});
