import { describe, expect, test } from "bun:test";
import { notificationHref, safeAppPath } from "../src/lib/notificationLinks";

const base = {
  action_url: null,
  post_id: null,
  garage_car_id: null,
  actor: { username: "@sam" },
  community_groups: null,
};

describe("notificationHref", () => {
  test("Lendawatt requests open the right side", () => {
    expect(
      notificationHref({ ...base, kind: "charge_request", action_url: "/ev-chargers/community" }),
    ).toBe("/ev-chargers/community?tab=requests&group=hosting");
    expect(notificationHref({ ...base, kind: "charge_update" })).toBe(
      "/ev-chargers/community?tab=requests&group=driver",
    );
  });
  test("a stored link wins, but a bare home link doesn't", () => {
    expect(notificationHref({ ...base, kind: "swap", action_url: "/marketplace/abc" })).toBe(
      "/marketplace/abc",
    );
    expect(notificationHref({ ...base, kind: "comment", action_url: "/", post_id: "p1" })).toBe(
      "/posts/p1",
    );
  });
  test("messages open the chat with that person", () => {
    expect(notificationHref({ ...base, kind: "message" })).toBe("/messages/sam");
  });
  test("follows open their profile", () => {
    expect(notificationHref({ ...base, kind: "profile_follow" })).toBe("/u/sam");
  });
  test("never follows links off RevMate", () => {
    expect(safeAppPath("https://evil.example/x")).toBeNull();
    expect(safeAppPath("//evil.example")).toBeNull();
    expect(safeAppPath("https://revmate.co.uk/meets")).toBe("/meets");
    expect(
      notificationHref({ ...base, kind: "like", action_url: "https://evil.example", actor: null }),
    ).toBe("/");
  });
});
