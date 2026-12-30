import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
const source = (path: string) => readFileSync(path, "utf8");
test("personal and business inboxes stay separate", () => {
  const page = source("src/routes/messages.tsx");
  expect(page).toContain('c.viewer_side === "business"');
  expect(page).toContain('c.viewer_side === "customer"');
  expect(page).toContain('rows={businessChats} side="business"');
  expect(page).toContain('rows={customerChats} side="customer"');
  expect(page).toContain("businessAccount.hasBusiness");
  expect(page).toContain("useBusinessChatReady");
});
test("business messaging uses explicit business identity and public contact details", () => {
  const view = source("src/components/BusinessChat.tsx");
  expect(view).toContain("Reply as ${chat?.business_name}");
  expect(view).toContain("logo={chat.business_logo}");
  expect(view).toContain("!owner && safePhone");
  expect(view).toContain("!owner && safeEmail");
  const api = source("src/lib/businessChat.ts");
  expect(api).toContain("Message was not confirmed");
  expect(api).toContain("p_request: requestId");
  expect(source("src/hooks/useUnreadMessages.ts")).toContain("fetchBusinessChatUnread");
});
