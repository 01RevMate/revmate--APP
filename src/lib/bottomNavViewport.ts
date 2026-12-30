// WebKit can anchor fixed bottom:0 to a stale layout viewport. Use the
// visual viewport's bottom in layout CSS pixels, without transforming the
// fixed layer. Invalid readings and pinch zoom retain the browser's fallback.
export type BottomNavViewport = {
  visualHeight: number;
  visualOffsetTop: number;
  scale: number;
  layoutHeight: number;
  innerHeight: number;
  barHeight: number;
};

export function bottomNavTop(m: BottomNavViewport): number | null {
  if (Object.values(m).some((n) => !Number.isFinite(n))) return null;
  if (Math.abs(m.scale - 1) > 0.01) return null;
  if (m.layoutHeight <= 0 || m.innerHeight <= 0 || m.barHeight <= 0) return null;
  if (m.visualHeight <= m.barHeight + 16) return null;
  // Ignore elastic negative offset during a scroll bounce, and fail closed on
  // corrupt/transient values during orientation or app restoration.
  const bottom = Math.max(0, m.visualOffsetTop) + m.visualHeight;
  if (bottom > 2 * Math.max(m.layoutHeight, m.innerHeight)) return null;
  return Math.round((bottom - m.barHeight) * 2) / 2;
}
