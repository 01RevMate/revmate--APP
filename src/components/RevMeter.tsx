// A small rev counter drawn like the RevMate logo (arc, three ticks, needle).
// Used to show how strong an advert or post is: the more you add, the
// higher it revs. Pure SVG, so it's sharp at any size and works offline.

import { revLevel } from "@/lib/revLevel";

// The dial sweeps 240°, from bottom-left (0) over the top to bottom-right (100).
const START = 210;
const SWEEP = 240;

function point(cx: number, cy: number, r: number, deg: number) {
  const rad = (deg * Math.PI) / 180;
  return [cx + r * Math.cos(rad), cy - r * Math.sin(rad)] as const;
}

function arc(cx: number, cy: number, r: number, from: number, to: number) {
  const [x1, y1] = point(cx, cy, r, from);
  const [x2, y2] = point(cx, cy, r, to);
  const large = from - to > 180 ? 1 : 0;
  return `M ${x1} ${y1} A ${r} ${r} 0 ${large} 1 ${x2} ${y2}`;
}

export function RevMeter({
  score,
  size = 64,
  showNumber = true,
  label,
}: {
  score: number;
  size?: number;
  showNumber?: boolean;
  /** Read out by screen readers, e.g. "Advert strength". */
  label?: string;
}) {
  const value = Math.max(0, Math.min(100, Math.round(score)));
  const level = revLevel(value);
  const needleDeg = START - (SWEEP * value) / 100;
  const [nx, ny] = point(50, 54, 33, needleDeg);
  const [tx, ty] = point(50, 54, 5, needleDeg + 180);
  return (
    <svg
      viewBox="0 0 100 92"
      width={size}
      height={(size * 92) / 100}
      role="img"
      aria-label={`${label ?? "Strength"}: ${value} out of 100, ${level.word}`}
      className="shrink-0"
    >
      {/* Three short ticks above the dial, like the logo. */}
      {[150, 90, 30].map((d) => {
        const [x1, y1] = point(50, 54, 44, d);
        const [x2, y2] = point(50, 54, 50, d);
        return (
          <line
            key={d}
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
            stroke="currentColor"
            strokeWidth={5}
            strokeLinecap="round"
            className="text-foreground/70"
          />
        );
      })}
      <path
        d={arc(50, 54, 36, START, START - SWEEP)}
        fill="none"
        stroke="currentColor"
        strokeWidth={9}
        strokeLinecap="round"
        className="text-foreground/15"
      />
      {value > 0 && (
        <path
          d={arc(50, 54, 36, START, needleDeg)}
          fill="none"
          stroke={level.stroke}
          strokeWidth={9}
          strokeLinecap="round"
          style={{ transition: "d 400ms ease" }}
        />
      )}
      <line
        x1={tx}
        y1={ty}
        x2={nx}
        y2={ny}
        stroke="currentColor"
        strokeWidth={4}
        strokeLinecap="round"
        className="text-foreground"
        style={{ transition: "all 400ms ease" }}
      />
      <circle cx={50} cy={54} r={5} className="fill-foreground" />
      {showNumber && (
        <text
          x={50}
          y={88}
          textAnchor="middle"
          className="fill-foreground"
          style={{ font: "800 17px Inter, system-ui, sans-serif" }}
        >
          {value}
        </text>
      )}
    </svg>
  );
}
