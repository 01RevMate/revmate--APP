import { useLayoutEffect, useRef, useState, type ReactNode } from "react";

type GliderRect = { left: number; top: number; width: number; height: number };

const sameRect = (a: GliderRect | null, b: GliderRect | null) =>
  a === b ||
  (!!a &&
    !!b &&
    a.left === b.left &&
    a.top === b.top &&
    a.width === b.width &&
    a.height === b.height);

// A pill-shaped tab row where the active background is one element that
// slides to match the active tab, instead of every tab carrying its own
// background. Unlike a fixed-split slider (equal-width tabs, translateX by
// index), this measures each button's real layout box — needed here since
// labels vary in length and some tabs carry an icon.
export function SlidingTabBar({
  activeId,
  className = "",
  gliderClassName = "bg-primary",
  compact = false,
  children,
}: {
  /** Less vertical room, for rows that sit beside other controls. */
  compact?: boolean;
  activeId: string;
  className?: string;
  gliderClassName?: string;
  children: (registerRef: (id: string) => (el: HTMLElement | null) => void) => ReactNode;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef(new Map<string, HTMLElement>());
  const [rect, setRect] = useState<GliderRect | null>(null);

  function registerRef(id: string) {
    return (el: HTMLElement | null) => {
      if (el) itemRefs.current.set(id, el);
      else itemRefs.current.delete(id);
    };
  }

  // Runs after every render, and again whenever the row or a tab changes size
  // (a font arriving, larger text, a tab appearing), so the pill never drifts.
  useLayoutEffect(() => {
    const measure = () => {
      const el = itemRefs.current.get(activeId);
      const next = el
        ? { left: el.offsetLeft, top: el.offsetTop, width: el.offsetWidth, height: el.offsetHeight }
        : null;
      setRect((prev) => (sameRect(prev, next) ? prev : next));
    };
    measure();
    const observer = new ResizeObserver(measure);
    if (containerRef.current) observer.observe(containerRef.current);
    itemRefs.current.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  });

  // Bring the chosen tab into the row when it's cut off or out of sight: on
  // a tab change (gliding, unless Reduce Motion is on) and when the row
  // changes width, e.g. turning the phone (instantly).
  useLayoutEffect(() => {
    const row = containerRef.current;
    if (!row) return;
    const reveal = (smooth: boolean) => {
      const el = itemRefs.current.get(activeId);
      if (!el) return;
      const hidden =
        el.offsetLeft < row.scrollLeft ||
        el.offsetLeft + el.offsetWidth > row.scrollLeft + row.clientWidth;
      if (!hidden) return;
      const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
      row.scrollTo({
        left: el.offsetLeft - (row.clientWidth - el.offsetWidth) / 2,
        behavior: smooth && !reduce ? "smooth" : "auto",
      });
    };
    reveal(true);
    let width = row.clientWidth;
    const observer = new ResizeObserver(() => {
      if (row.clientWidth === width) return;
      width = row.clientWidth;
      reveal(false);
    });
    observer.observe(row);
    return () => observer.disconnect();
  }, [activeId]);

  return (
    <div
      ref={containerRef}
      className={`filter-scroll no-scrollbar relative mb-0 flex gap-3 overflow-x-auto px-4 ${compact ? "py-2" : "-mt-2 py-5"} ${className}`}
    >
      {rect && (
        <span
          aria-hidden
          className={`absolute z-0 rounded-full transition-all duration-200 ease-out motion-reduce:transition-none ${gliderClassName}`}
          style={{ left: rect.left, top: rect.top, width: rect.width, height: rect.height }}
        />
      )}
      {children(registerRef)}
    </div>
  );
}
