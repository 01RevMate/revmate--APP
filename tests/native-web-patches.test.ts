import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { loadFailed } from "../src/lib/loadState";

const src = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

describe("loadFailed", () => {
  test("a real error is a failure", () => {
    expect(loadFailed({ isError: true, isPending: false, fetchStatus: "idle" })).toBe(true);
  });
  test("waiting because the device is offline is a failure", () => {
    expect(loadFailed({ isError: false, isPending: true, fetchStatus: "paused" })).toBe(true);
  });
  test("not fetched yet (server render) or still loading is not a failure", () => {
    expect(loadFailed({ isError: false, isPending: true, fetchStatus: "idle" })).toBe(false);
    expect(loadFailed({ isError: false, isPending: true, fetchStatus: "fetching" })).toBe(false);
  });
  test("loaded data is not a failure", () => {
    expect(loadFailed({ isError: false, isPending: false, fetchStatus: "idle" })).toBe(false);
  });
});

describe("review fixes stay in place", () => {
  test("each chat is its own thread state (no draft or scroll carried to another person)", () => {
    expect(src("src/routes/messages.$username.tsx")).toContain(
      "<MessageThreadPageContent key={username.toLowerCase()} />",
    );
  });

  test("watch button: square 44px tap area outside the advert link, 32px circle inside", () => {
    const card = src("src/components/MarketListingCard.tsx");
    const btn = card.slice(
      card.indexOf("group/watch"),
      card.indexOf("</button>", card.indexOf("group/watch")),
    );
    expect(btn).toContain("size-11");
    expect(btn.split('"')[0]).not.toContain("rounded-full"); // a round area lets corner taps open the advert
    expect(btn).toContain("size-8");
    expect(card.indexOf("group/watch")).toBeGreaterThan(card.indexOf("</Link>"));
  });

  test("/sell-breaking bottom button sits above the tab bar", () => {
    const page = src("src/routes/sell-breaking.tsx");
    expect(page).toContain('bottom: "var(--bottom-nav-offset, 0px)"');
    expect(page).not.toMatch(/fixed inset-x-0 bottom-0 z-30/);
    expect(src("src/components/BottomNav.tsx")).toContain("--bottom-nav-offset");
  });

  test("offline says it will load by itself instead of offering a retry that can't work", () => {
    const lp = src("src/components/LoadProblem.tsx");
    expect(lp).toContain("You're offline");
    expect(lp).toContain('addEventListener("online"');
  });

  test("sliding tab pill respects Reduce Motion", () => {
    const tabs = src("src/components/SlidingTabBar.tsx");
    expect(tabs).toContain("motion-reduce:transition-none");
    expect(tabs).toContain("prefers-reduced-motion: reduce");
  });

  test("long names in post headers truncate instead of widening the card", () => {
    const card = src("src/components/PostCard.tsx");
    expect(card.match(/min-w-0 max-w-full truncate/g)?.length).toBe(2);
    expect(card).toContain("[overflow-wrap:anywhere]");
  });
});
