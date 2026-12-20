import { describe, expect, test } from "bun:test";
import { activity, lastSeen, sourceLabel, type PersonStats } from "../src/lib/adminPeople";

const base: PersonStats = {
  user_id: "u",
  last_sign_in_at: null,
  source: null,
  campaign: null,
  landing: null,
  invited_by: null,
  garage_cars: 0,
  adverts_live: 0,
  posts: 0,
  chats: 0,
  messages_7d: 0,
  messages_30d: 0,
  messages_total: 0,
  last_message_at: null,
};
const now = new Date("2026-12-20T15:00:00Z");

describe("people labels", () => {
  test("activity uses the latest sign of life", () => {
    const seen = lastSeen("2026-12-10", { ...base, last_message_at: "2026-12-19T22:00:00Z" });
    expect(activity(seen, now).label).toBe("Active yesterday");
    expect(activity(lastSeen("2026-12-20", base), now)).toEqual({
      level: "today",
      label: "Active today",
    });
    expect(activity(lastSeen("2026-12-01", base), now).label).toBe("Active 2 weeks ago");
    expect(activity(lastSeen("2026-09-01", base), now).label).toBe("Last active 3 months ago");
    expect(activity(lastSeen(null, base), now).label).toBe("Not active yet");
  });
  test("where they came from", () => {
    expect(sourceLabel({ ...base, source: "tiktok", campaign: "swap-free" })).toBe(
      "TikTok · swap-free",
    );
    expect(sourceLabel({ ...base, source: "tiktok", invited_by: "jamie" })).toBe(
      "Invited by @jamie",
    );
    expect(sourceLabel(base)).toBeNull();
  });
});
