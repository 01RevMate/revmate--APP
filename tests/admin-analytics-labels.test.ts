import { describe, expect, test } from "bun:test";
import { pageArea } from "@/lib/siteAnalytics";
import { aiSummary, change, duration, insights, sourceStats, type Analytics } from "@/lib/adminAnalytics";

const zero: [number, number] = [0, 0];
function sample(over: Partial<Analytics> = {}): Analytics {
  const kpis = Object.fromEntries(
    ["visitors", "guest_visitors", "page_views", "signups", "active_members", "posts", "comments", "likes", "messages", "adverts", "garage_cars", "swap_offers", "price_offers", "advert_views", "shares"].map((k) => [k, zero]),
  ) as Analytics["kpis"];
  return {
    days: 7, today: "2026-12-20",
    live: { total: 0, members: 0, areas: [], sources: [] },
    totals: { members: 0, active_today: 0, active_7d: 0, active_30d: 0, never_back: 0 },
    kpis, daily: [], hours: [], weekdays: [], areas: [], landings: [], sources: [],
    funnel: { visitors: 0, signups: 0, cars: 0, adverts: 0, posts: 0, messagers: 0, came_back: 0 },
    campaigns: [], top_adverts: [], top_posts: [], post_types: [], feedback: 0,
    ...over,
  };
}
const src = (source: string, visitors: number, signups: number, one_page = 0) => ({
  source, visitors, guests: visitors, pages: visitors * 2, one_page, secs: visitors * 90,
  signups, cars: signups, adverts: 0, posts: 0, messagers: 0, active_7d: 0,
});

describe("pageArea", () => {
  test("groups paths into fixed areas", () => {
    expect(pageArea("/")).toBe("home");
    expect(pageArea("/marketplace")).toBe("marketplace");
    expect(pageArea("/marketplace/abc")).toBe("listing");
    expect(pageArea("/swap-free")).toBe("swaps");
    expect(pageArea("/go/tiktok")).toBe("landing");
    expect(pageArea("/admin")).toBe("admin");
    expect(pageArea("/u/jamie")).toBe("profile");
    expect(pageArea("/something-new")).toBe("other");
    for (const p of ["/", "/a/b/c", "/Garage/", "/messages/revmate-team"]) {
      expect(pageArea(p)).toMatch(/^[a-z_-]{1,24}$/);
    }
  });
});

describe("analytics reading", () => {
  test("maths helpers", () => {
    expect(change([15, 10])).toBe(50);
    expect(change([5, 0])).toBeNull();
    expect(change([0, 0])).toBe(0);
    expect(duration(45)).toBe("45s");
    expect(duration(125)).toBe("2m 5s");
    expect(sourceStats(src("tiktok", 10, 2, 5))).toMatchObject({ joinRate: 20, leftAtOnce: 50, pagesPerVisit: 2 });
  });

  test("names the best and worst source and high bounce", () => {
    const out = insights(sample({ sources: [src("tiktok", 50, 10), src("facebook", 40, 1, 30)] }));
    const text = out.map((i) => i.text).join("\n");
    expect(text).toContain("TikTok turns the most visitors into members (20%");
    expect(text).toContain("Facebook sends 40 visitors but only 3% join");
    expect(text).toContain("75% of Facebook visitors leave after one page");
  });

  test("ignores tiny samples and says so when there's nothing", () => {
    const out = insights(sample({ sources: [src("tiktok", 3, 1)] }));
    expect(out).toHaveLength(1);
    expect(out[0]!.text).toContain("Not enough visits");
  });

  test("AI summary is plain numbers", () => {
    const text = aiSummary(sample({ sources: [src("tiktok", 50, 10)] }));
    expect(text).toContain("TikTok: 50");
    expect(text).toContain("last 7 days");
  });
});
