import type { DashSymbol } from "@/lib/diagnosis";

// Dashboard warning lights, drawn the way they look on a real dash, in their
// usual colour: red means stop, amber means get it checked.

const RED = "text-red-500";
const AMBER = "text-amber-500";

const DASH_COLOUR: Record<DashSymbol, string> = {
  engine: AMBER,
  oil: RED,
  battery: RED,
  temp: RED,
  brake: RED,
  abs: AMBER,
  airbag: RED,
  tyre: AMBER,
  dpf: AMBER,
  glow: AMBER,
  ev_check: AMBER,
  turtle: AMBER,
};

function Shapes({ symbol }: { symbol: DashSymbol }) {
  switch (symbol) {
    case "engine":
      return (
        <>
          <path d="M9 12h3v-2h-2V8h8v2h-2v2h5l2 2h2v-2h2v10h-2v-2h-2l-3 4h-9l-3-3H9z" />
          <path d="M9 15H5m0-3v7" />
        </>
      );
    case "oil":
      return (
        <>
          <path d="M6 14h13l9-3-8 9H9l-3-3z" />
          <path d="M6 14l-3-1.5V16l3 1" />
          <path d="M12 14v-2.5h4V14" />
          <path d="M27.5 18.5c0 1.6-2.2 1.6-2.2 0 0-.9 1.1-2.2 1.1-2.2s1.1 1.3 1.1 2.2z" />
        </>
      );
    case "battery":
      return (
        <>
          <rect x="5" y="10" width="22" height="15" rx="1.5" />
          <path d="M8.5 10V7.5h4V10M19.5 10V7.5h4V10" />
          <path d="M8.5 17.5h4m-2-2v4M19.5 17.5h4" />
        </>
      );
    case "temp":
      return (
        <>
          <path d="M16 4.5v13" />
          <circle cx="16" cy="20.5" r="3" />
          <path d="M16 8h3.5M16 12h3.5" />
          <path d="M5 27c2.2-1.6 3.8-1.6 6 0s3.8 1.6 6 0 3.8-1.6 6 0 3.8 1.6 4 0" />
        </>
      );
    case "brake":
      return (
        <>
          <circle cx="16" cy="16" r="7.5" />
          <path d="M16 11.5v5.5" />
          <circle cx="16" cy="20.3" r=".9" fill="currentColor" stroke="none" />
          <path d="M6.5 8.5a11 11 0 0 0 0 15M25.5 8.5a11 11 0 0 1 0 15" />
        </>
      );
    case "abs":
      return (
        <>
          <circle cx="16" cy="16" r="8" />
          <text
            x="16"
            y="18"
            textAnchor="middle"
            fontSize="5.4"
            fontWeight="800"
            fontFamily="system-ui, sans-serif"
            fill="currentColor"
            stroke="none"
          >
            ABS
          </text>
          <path d="M6.5 8.5a11 11 0 0 0 0 15M25.5 8.5a11 11 0 0 1 0 15" />
        </>
      );
    case "airbag":
      return (
        <>
          <circle cx="11" cy="7" r="2.4" />
          <path d="M11.5 11l-2 8h6.5l3 6" />
          <path d="M10.5 14l4.5 3" />
          <path d="M7 9.5L6 21h4" />
          <circle cx="22" cy="12" r="4.5" fill="currentColor" fillOpacity=".25" />
        </>
      );
    case "tyre":
      return (
        <>
          <path d="M8 24c-3.5-4.5-3.5-11 0-16h16c3.5 5 3.5 11.5 0 16" />
          <path d="M5 26.5h22M9 26.5v-2M13 26.5v-2M19 26.5v-2M23 26.5v-2" />
          <path d="M16 11v6.5" />
          <circle cx="16" cy="21" r=".9" fill="currentColor" stroke="none" />
        </>
      );
    case "dpf":
      return (
        <>
          <rect x="8" y="9" width="16" height="14" rx="1.5" />
          <path d="M3 16h5M24 16h5" />
          {[12, 16, 20].flatMap((x) =>
            [13, 16, 19].map((y) => (
              <circle key={`${x}-${y}`} cx={x} cy={y} r=".9" fill="currentColor" stroke="none" />
            )),
          )}
        </>
      );
    case "glow":
      return <path d="M4 19c1.5-7 5-7 5 0s3.5 7 5 0 3.5-7 5 0 3.5 7 5 0 3.5-7 4 0" />;
    case "ev_check":
      return (
        <>
          <path d="M5 21v-4.5L8.5 11h15l3.5 5.5V21z" />
          <circle cx="10" cy="22" r="2" />
          <circle cx="22" cy="22" r="2" />
          <path d="M16 12.5v4" />
          <circle cx="16" cy="18.8" r=".8" fill="currentColor" stroke="none" />
        </>
      );
    case "turtle":
      return (
        <>
          <path d="M6 20a10 8 0 0 1 19 0z" />
          <path d="M11 20l2.5-5h5l2.5 5" />
          <circle cx="27.5" cy="17.5" r="2" />
          <path d="M9 20v3M22 20v3" />
        </>
      );
  }
}

/** A dashboard warning light. Coloured like the real one unless `plain`. */
export function DashIcon({
  symbol,
  className = "size-7",
  plain = false,
}: {
  symbol: DashSymbol;
  className?: string;
  /** Use the surrounding text colour (e.g. white on a coloured tile). */
  plain?: boolean;
}) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className={`${className} shrink-0 ${plain ? "" : DASH_COLOUR[symbol]}`}
    >
      <Shapes symbol={symbol} />
    </svg>
  );
}
