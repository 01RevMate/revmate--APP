import { describe, expect, test } from "bun:test";
import { pageArea } from "@/lib/siteAnalytics";
import { advertResumePath, readThen, stepTotals, actionTotals } from "@/lib/advertSteps";
import {
  aiSummary,
  change,
  duration,
  insights,
  sourceStats,
  type Analytics,
} from "@/lib/adminAnalytics";

const zero: [number, number] = [0, 0];
function sample(over: Partial<Analytics> = {}): Analytics {
  const kpis = Object.fromEntries(
    [
      "visitors",
      "guest_visitors",
      "page_views",
      "signups",
      "active_members",
      "posts",
      "comments",
      "likes",
      "messages",
      "adverts",
      "garage_cars",
      "swap_offers",
      "price_offers",
      "advert_views",
      "shares",
    ].map((k) => [k, zero]),
  ) as Analytics["kpis"];
  return {
    days: 7,
    today: "2026-12-20",
    live: { total: 0, members: 0, areas: [], sources: [] },
    totals: { members: 0, active_today: 0, active_7d: 0, active_30d: 0, never_back: 0 },
    kpis,
    daily: [],
    hours: [],
    weekdays: [],
    areas: [],
    landings: [],
    sources: [],
    funnel: { visitors: 0, signups: 0, cars: 0, adverts: 0, posts: 0, messagers: 0, came_back: 0 },
    campaigns: [],
    top_adverts: [],
    top_posts: [],
    post_types: [],
    feedback: 0,
    ...over,
  };
}
const src = (source: string, visitors: number, signups: number, one_page = 0) => ({
  source,
  visitors,
  guests: visitors,
  pages: visitors * 2,
  one_page,
  secs: visitors * 90,
  signups,
  cars: signups,
  adverts: 0,
  posts: 0,
  messagers: 0,
  active_7d: 0,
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
    expect(sourceStats(src("tiktok", 10, 2, 5))).toMatchObject({
      joinRate: 20,
      leftAtOnce: 50,
      pagesPerVisit: 2,
    });
  });

  test("names the best and worst source and high bounce", () => {
    const out = insights(sample({ sources: [src("tiktok", 50, 10), src("facebook", 40, 1, 30)] }), {
      visitsSince: "2026-01-01",
    });
    const text = out.map((i) => i.text).join("\n");
    expect(text).toContain("TikTok turns the most visitors into members (20%");
    expect(text).toContain("Facebook sends 40 visitors but only 3% join");
    expect(text).toContain("75% of Facebook visitors leave after one page");
  });

  test("ignores tiny samples and says so when there's nothing", () => {
    const out = insights(sample({ sources: [src("tiktok", 3, 1)] }), { visitsSince: "2026-01-01" });
    expect(out).toHaveLength(1);
    expect(out[0]!.text).toContain("Not enough visits");
  });

  test("AI summary is plain numbers", () => {
    const text = aiSummary(sample({ sources: [src("tiktok", 50, 10)] }));
    expect(text).toContain("TikTok: 50");
    expect(text).toContain("last 7 days");
  });
});

describe("tracking honesty and advert to offer", () => {
  const withDaily = (over: Partial<Analytics> = {}) =>
    sample({
      daily: [
        {
          day: "2026-12-14",
          visitors: 0,
          views: 0,
          signups: 0,
          active: 0,
          posts: 0,
          messages: 0,
          adverts: 0,
        },
      ],
      ...over,
    });

  test("no rates or best times while visit counts are newer than the period", () => {
    const a = withDaily({
      sources: [src("tiktok", 50, 10), src("facebook", 40, 1, 30)],
      hours: [{ hour: 20, views: 500 }],
    });
    const text = insights(a, { visitsSince: "2026-12-19" })
      .map((i) => i.text)
      .join("\n");
    expect(text).toContain("Visit counts only started on 19 Dec");
    expect(text).not.toContain("turns the most visitors");
    expect(text).not.toContain("Busiest time");
    const full = insights(a, { visitsSince: "2026-01-01" })
      .map((i) => i.text)
      .join("\n");
    expect(full).toContain("turns the most visitors");
  });

  test("calls out adverts with no offers", () => {
    const kpis = { ...sample().kpis, adverts: [8, 2] as [number, number] };
    const text = insights(withDaily({ kpis }), { visitsSince: "2026-01-01" })
      .map((i) => i.text)
      .join("\n");
    expect(text).toContain("No swap or price offers were sent");
  });

  test("tells looking-but-not-tapping apart from losing people at sign-up", () => {
    const quiet = insights(withDaily(), {
      visitsSince: "2026-01-01",
      steps: { view: 100, tap: 2, asked_to_join: 0, back_after_join: 0, sent: 0 },
    });
    expect(quiet.map((i) => i.text).join()).toContain("only 2% tap");
    const lost = insights(withDaily(), {
      visitsSince: "2026-01-01",
      steps: { view: 100, tap: 30, asked_to_join: 20, back_after_join: 3, sent: 2 },
    });
    expect(lost.map((i) => i.text).join()).toContain("only 15% came back to the advert");
  });

  test("resume links and step totals", () => {
    expect(advertResumePath("abc-1", "swap")).toBe("/marketplace/abc-1?then=swap");
    expect(readThen("then=offer&from=suggested")).toBe("offer");
    expect(readThen("then=steal")).toBeNull();
    const rows = [
      { source: "tiktok", member: false, step: "view" as const, action: "none" as const, n: 5 },
      { source: "facebook", member: true, step: "sent" as const, action: "swap" as const, n: 2 },
    ];
    expect(stepTotals(rows)).toMatchObject({ view: 5, sent: 2 });
    expect(stepTotals(rows, "tiktok").sent).toBe(0);
    expect(actionTotals(rows, "sent")).toEqual({ swap: 2, offer: 0, message: 0 });
  });

  test("AI summary warns when visits are partial", () => {
    expect(aiSummary(withDaily(), { partial: true, visitsSince: "2026-12-19" })).toContain(
      "Don't divide sign-ups by visitors",
    );
  });
});

describe("simple view", () => {
  const row = (source: string, visitors: number) => ({
    source,
    visitors,
    guests: visitors,
    pages: visitors * 2,
    one_page: 0,
    secs: 0,
    signups: 1,
    cars: 0,
    adverts: 0,
    posts: 0,
    messagers: 0,
    active_7d: 0,
  });
  const withKpis = (over: Partial<Analytics>) => {
    const a = sample(over);
    a.kpis.visitors = [50, 40];
    a.kpis.signups = [3, 0];
    return a;
  };

  test("your Lovable testing is hidden from sources and named plainly", async () => {
    const { realSources, testVisits, sourceName } = await import("@/lib/adminAnalytics");
    const a = withKpis({ sources: [row("tiktok", 40), row("lovable", 9)] });
    expect(realSources(a).map((s) => s.source)).toEqual(["tiktok"]);
    expect(testVisits(a)).toBe(9);
    expect(sourceName("lovable")).toContain("testing");
  });

  test("plain summary reads as sentences, never names a test source", async () => {
    const { plainSummary } = await import("@/lib/adminAnalytics");
    const a = withKpis({ sources: [row("lovable", 999), row("tiktok", 40)] });
    const text = plainSummary(a, "in the last 7 days").map((l) => l.text);
    expect(text[0]).toBe(
      "50 people visited RevMate in the last 7 days, up 25% on the 7 days before.",
    );
    expect(text.join(" ")).toContain("Most people came from TikTok");
    expect(text.join(" ")).not.toMatch(/lovable/i);
  });

  test("a quiet period says so instead of zeros", async () => {
    const { plainSummary } = await import("@/lib/adminAnalytics");
    expect(plainSummary(sample(), "today")[0]!.kind).toBe("quiet");
  });
});
