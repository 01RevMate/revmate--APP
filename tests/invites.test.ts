import { describe, expect, test } from "bun:test";
import { cleanInviter, inviteUrl } from "../src/lib/invites";

describe("invite links", () => {
  test("usernames are tidied and checked", () => {
    expect(cleanInviter("@Jordan")).toBe("jordan");
    expect(cleanInviter(" driver.123 ")).toBe("driver.123");
    expect(cleanInviter("ab")).toBeNull();
    expect(cleanInviter("bad/name")).toBeNull();
    expect(cleanInviter("<script>")).toBeNull();
    expect(cleanInviter(null)).toBeNull();
  });
  test("link uses the username without @", () => {
    expect(inviteUrl("@jordan")).toMatch(/\/i\/jordan$/);
  });
});
