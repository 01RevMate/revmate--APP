import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const src = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const nav = src("src/components/BottomNav.tsx");
const shell = src("src/routes/__root.tsx");

describe("mobile bottom navigation", () => {
  test("the viewport anchor is stationary and glass/slide are separate", () => {
    const bar = nav.slice(nav.indexOf("<nav"), nav.indexOf(">", nav.indexOf("<nav")));
    expect(bar).toContain("fixed inset-x-0 bottom-0");
    expect(bar).toContain("pointer-events-none md:hidden");
    expect(bar).not.toMatch(/backdrop-|translate-|transition-transform|bg-card\//);
    expect(nav).toContain("useHideOnScroll(8, pathname)");
    expect(nav).toContain("backdrop-blur");
    expect(nav).toContain("transition-opacity");
    expect(nav).toContain("inert={hidden}");
    expect(nav).toContain("translate-y-[calc(100%+0.5rem)] pointer-events-none");
  });

  test("safe area and actual measured bar height clear the page content", () => {
    expect(nav).toContain("max(env(safe-area-inset-bottom), 0.5rem)");
    expect(nav).toContain("el && shown ? el.offsetHeight : 0");
    expect(nav).toContain("hidden ? 0 : height");
    expect(nav).toContain("new ResizeObserver(update)");
    expect(nav).toContain("[nav, shown, hidden]");
    expect(shell).toContain("var(--bottom-nav-height,0px)_+_0.5rem");
    expect(shell).toContain("md:pb-0");
  });

  test("route changes, viewport changes and cancelled frames cannot leave a stuck state", () => {
    const hook = src("src/hooks/useHideOnScroll.ts");
    expect(hook).toContain("[threshold, resetKey]");
    expect(hook).toContain("window.cancelAnimationFrame(frame)");
    expect(hook).toContain('window.visualViewport?.addEventListener("resize", reset)');
    expect(hook).toContain("Math.max(0, window.scrollY)");
    expect(hook).toContain("setHidden(false)");
  });

  test("viewport position is corrected without transforming the outer anchor", () => {
    const hook = src("src/hooks/useBottomNavViewport.ts");
    expect(nav).toContain("useBottomNavViewport(navRef, shown, pathname)");
    expect(hook).toContain('el.style.bottom = "auto"');
    expect(hook).toContain("el.style.top = next");
    expect(hook).not.toContain("el.style.transform");
    expect(hook).toContain('window.addEventListener("pageshow", settle)');
    expect(hook).toContain('document.addEventListener("focusout", settle)');
    expect(hook).toContain("observer.disconnect()");
  });

  test("guest campaign pages still omit app tabs and protected actions retain auth gates", () => {
    expect(nav).toContain("!(!user && isInvitePath(pathname))");
    expect(nav).toContain("if (!shown) return null");
    expect(nav).toContain('label="Garage" requireAuth');
    expect(nav).toMatch(/label="Messages"\s+requireAuth/);
    expect(nav).toContain("openAuthModal");
    expect(src("src/routes/sell-breaking.tsx")).toContain(
      'bottom: "var(--bottom-nav-offset, 0px)"',
    );
  });
});
