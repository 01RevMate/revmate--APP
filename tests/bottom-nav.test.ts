import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const src = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const nav = src("src/components/BottomNav.tsx");
const shell = src("src/routes/__root.tsx");

describe("mobile bottom navigation", () => {
  test("a stationary opaque fixed bar never changes compositing state while scrolling", () => {
    const bar = nav.slice(nav.indexOf("<nav"), nav.indexOf(">", nav.indexOf("<nav")));
    expect(bar).toContain("fixed inset-x-0 bottom-0");
    expect(bar).toContain("bg-card md:hidden");
    expect(bar).not.toMatch(/backdrop-|translate-|transition-transform|bg-card\//);
    expect(nav).not.toContain("useHideOnScroll");
  });

  test("safe area and actual measured bar height clear the page content", () => {
    expect(nav).toContain("max(env(safe-area-inset-bottom), 0.5rem)");
    expect(nav).toContain("el && shown ? el.offsetHeight : 0");
    expect(nav).toContain("new ResizeObserver(update)");
    expect(nav).toContain("[nav, shown]");
    expect(shell).toContain("var(--bottom-nav-offset,0px)_+_0.5rem");
    expect(shell).toContain("md:pb-0");
  });

  test("guest campaign pages still omit app tabs and protected actions retain auth gates", () => {
    expect(nav).toContain("!(!user && isInvitePath(pathname))");
    expect(nav).toContain("if (!shown) return null");
    expect(nav).toContain('label="Garage" requireAuth');
    expect(nav).toContain('label="Messages" requireAuth');
    expect(nav).toContain("openAuthModal");
    expect(src("src/routes/sell-breaking.tsx")).toContain(
      'bottom: "var(--bottom-nav-offset, 0px)"',
    );
  });
});
