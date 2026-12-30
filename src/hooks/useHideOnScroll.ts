import { useEffect, useRef, useState } from "react";

// Scrolling down hides the bar, scrolling up brings it back — a small
// threshold avoids flicker from tiny scroll jitters (e.g. iOS rubber-band
// bounce), and it stays visible near the very top of the page.
export function useHideOnScroll(threshold = 8, resetKey?: string) {
  const [hidden, setHidden] = useState(false);
  const lastY = useRef(0);

  useEffect(() => {
    // The bottom bar supplies its route key. Reset after navigation or
    // viewport changes (e.g. iOS keyboard/browser chrome), not just a scroll.
    const resettable = resetKey !== undefined;
    let frame: number | null = null;
    const reset = () => {
      if (frame !== null) window.cancelAnimationFrame(frame);
      frame = null;
      lastY.current = Math.max(0, window.scrollY);
      setHidden(false);
    };
    lastY.current = Math.max(0, window.scrollY);
    if (resettable) setHidden(false);

    function update() {
      const y = Math.max(0, window.scrollY);
      const delta = y - lastY.current;
      if (resettable && y <= 64) {
        setHidden(false);
        lastY.current = y;
      } else if (Math.abs(delta) > threshold) {
        setHidden(delta > 0 && y > 64);
        lastY.current = y;
      }
      frame = null;
    }

    function onScroll() {
      if (frame === null) frame = window.requestAnimationFrame(update);
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    if (resettable) {
      window.addEventListener("resize", reset);
      window.addEventListener("pageshow", reset);
      window.visualViewport?.addEventListener("resize", reset);
    }
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame !== null) window.cancelAnimationFrame(frame);
      if (resettable) {
        window.removeEventListener("resize", reset);
        window.removeEventListener("pageshow", reset);
        window.visualViewport?.removeEventListener("resize", reset);
      }
    };
  }, [threshold, resetKey]);

  return hidden;
}
