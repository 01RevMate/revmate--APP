import { describe, expect, test } from "bun:test";
import { readFileSync } from "fs";
import { join } from "path";

// Guards the day-mode photo fix: photo tiles/cards are never dimmed, scaled or
// glowed by the generic button effects, the photo itself is never filtered,
// and the advert box joins straight onto media above it.
const root = join(import.meta.dir, "..");
const read = (f: string) => readFileSync(join(root, f), "utf8");
const css = read("src/styles.css");

describe("feed photos", () => {
  test("every generic button effect rule skips .media-tile and .media-card", () => {
    const rules = [
      ...css.matchAll(
        /body:not\(\.charge-theme\)\s*:is\(button, a, \[role="button"\]\)[\s\S]*?\{/g,
      ),
    ].map((m) => m[0]);
    expect(rules.length).toBeGreaterThanOrEqual(5);
    for (const r of rules) {
      expect(r).toContain(".media-tile");
      expect(r).toContain(".media-card");
    }
  });
  test("media styles never filter or fade the picture", () => {
    const block = css.slice(css.indexOf(".media-grid {"), css.indexOf("/* Toggle switches"));
    expect(block).not.toMatch(/filter|opacity|mix-blend|brightness|transform/);
  });
  test("post photo tiles use .media-tile (no bg-* class) and no hover zoom", () => {
    const pc = read("src/components/PostCard.tsx");
    expect(pc).toContain("className={`media-tile relative overflow-hidden");
    expect(pc).not.toContain("hover:scale-[1.01]");
    expect(pc).toContain("media-grid grid gap-0.5");
  });
  test("advert box: attached variant has no top gap; unattached keeps mt-3", () => {
    const box = read("src/components/ForSaleListingBox.tsx");
    expect(box).toContain('${attached ? "border-t border-border" : "mt-3"}');
    expect(box).toContain("media-card block min-h-11 bg-primary");
    expect(read("src/components/PostCard.tsx")).toContain("attached={priceAttached}");
    expect(read("src/components/RepostedPost.tsx")).toContain(
      "attached={visibleImages.length > 0 || !!media}",
    );
  });
  test("Buy & Sell advert cards opt out of press dimming", () => {
    expect(read("src/components/MarketListingCard.tsx")).toContain("media-card group flex h-full");
  });
});
