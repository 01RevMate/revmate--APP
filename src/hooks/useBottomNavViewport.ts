import { useEffect } from "react";
import { bottomNavTop } from "@/lib/bottomNavViewport";

/**
 * In affected iOS WebKit views, bottom:0 can use stale viewport geometry.
 * Anchor the stationary nav by its top, measured against the current visible
 * viewport. Do not translate the fixed layer. Only its separate controls
 * animate; fall back to regular CSS for unsupported/zoomed viewports.
 */
export function useBottomNavViewport(
  nav: React.RefObject<HTMLElement | null>,
  shown: boolean,
  route: string,
) {
  useEffect(() => {
    const el = nav.current;
    if (!el || !shown) return;
    const viewport = window.visualViewport;
    const mobile = window.matchMedia("(max-width: 767px)");
    // Keep ordinary CSS anchoring on non-Apple browsers.
    const appleMobile =
      /iPhone|iPad|iPod/.test(navigator.userAgent) ||
      (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
    if (!viewport || !appleMobile) return;
    let frame: number | null = null;
    let settlements: ReturnType<typeof setTimeout>[] = [];
    const reset = () => {
      el.style.top = "";
      el.style.bottom = "";
    };
    const update = () => {
      frame = null;
      if (!mobile.matches || !el.offsetHeight) {
        reset();
        return;
      }
      const top = bottomNavTop({
        layoutHeight: document.documentElement.clientHeight,
        innerHeight: window.innerHeight,
        visualHeight: viewport.height,
        visualOffsetTop: viewport.offsetTop,
        scale: viewport.scale,
        barHeight: el.offsetHeight,
      });
      if (top === null) {
        reset();
        return;
      }
      // Always use a top coordinate, not a computed bottom adjustment:
      // reported CSSOM geometry can agree while WebKit paints bottom:0 wrong.
      const next = `${top}px`;
      if (el.style.top !== next || el.style.bottom !== "auto") {
        el.style.bottom = "auto";
        el.style.top = next;
      }
    };
    const schedule = () => {
      if (frame === null) frame = window.requestAnimationFrame(update);
    };
    const settle = () => {
      schedule();
      settlements.forEach(clearTimeout);
      // Keyboard dismissal, app restoration and orientation changes sometimes
      // publish viewport measurements late. Re-read briefly, not continuously.
      settlements = [100, 300, 700].map((ms) => setTimeout(schedule, ms));
    };
    settle();
    const observer = new ResizeObserver(schedule);
    observer.observe(el);
    viewport.addEventListener("resize", settle);
    viewport.addEventListener("scroll", schedule);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", settle);
    window.addEventListener("orientationchange", settle);
    window.addEventListener("pageshow", settle);
    document.addEventListener("visibilitychange", settle);
    document.addEventListener("focusin", settle);
    document.addEventListener("focusout", settle);
    return () => {
      if (frame !== null) window.cancelAnimationFrame(frame);
      settlements.forEach(clearTimeout);
      observer.disconnect();
      viewport.removeEventListener("resize", settle);
      viewport.removeEventListener("scroll", schedule);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", settle);
      window.removeEventListener("orientationchange", settle);
      window.removeEventListener("pageshow", settle);
      document.removeEventListener("visibilitychange", settle);
      document.removeEventListener("focusin", settle);
      document.removeEventListener("focusout", settle);
      reset();
    };
  }, [nav, shown, route]);
}
