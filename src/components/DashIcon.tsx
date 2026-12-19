import type { DashSymbol } from "@/lib/diagnosis";

// Dashboard warning lights, drawn the way they look on a real dash, in their
// usual colour: red means stop, amber means get it checked.

const RED = "text-red-500";
const AMBER = "text-amber-500";
const GREEN = "text-green-500";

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
  oil_level: AMBER,
  pads: AMBER,
  steering: AMBER,
  epb: AMBER,
  traction: AMBER,
  epc: AMBER,
  gearbox: AMBER,
  key: AMBER,
  bulb: AMBER,
  service: AMBER,
  info: GREEN,
};

/** A small exclamation mark, centred on x. */
function Bang({ x, top, bottom }: { x: number; top: number; bottom: number }) {
  return (
    <>
      <path d={`M${x} ${top}v${bottom - top}`} />
      <circle cx={x} cy={bottom + 3.3} r=".9" fill="currentColor" stroke="none" />
    </>
  );
}

/** Bold letters drawn as text, used by ABS and EPC style lights. */
function Letters({ text, size, y = 18 }: { text: string; size: number; y?: number }) {
  return (
    <text
      x="16"
      y={y}
      textAnchor="middle"
      fontSize={size}
      fontWeight="800"
      fontFamily="system-ui, sans-serif"
      fill="currentColor"
      stroke="none"
    >
      {text}
    </text>
  );
}

const BRAKE_ARCS = "M6.5 8.5a11 11 0 0 0 0 15M25.5 8.5a11 11 0 0 1 0 15";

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
          <path d={BRAKE_ARCS} />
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
          <path d={BRAKE_ARCS} />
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
    case "oil_level":
      return (
        <>
          <path d="M6 12h13l9-3-8 9H9l-3-3z" />
          <path d="M6 12l-3-1.5V14l3 1" />
          <path d="M12 12V9.5h4V12" />
          <path d="M5 25c2-1.4 3.7-1.4 5.5 0s3.7 1.4 5.5 0 3.7-1.4 5.5 0 3.7 1.4 5.5 0" />
        </>
      );
    case "pads":
      return (
        <>
          <circle cx="16" cy="16" r="6.5" />
          <path d="M9.5 6.5a12 12 0 0 0 0 19M22.5 6.5a12 12 0 0 1 0 19" strokeDasharray="2.6 2.4" />
        </>
      );
    case "steering":
      return (
        <>
          <circle cx="13" cy="16" r="8.5" />
          <circle cx="13" cy="16" r="2.3" />
          <path d="M4.8 14.5h5.9M15.3 14.5h5.9M13 18.3v6" />
          <Bang x={27.5} top={9} bottom={18} />
        </>
      );
    case "epb":
      return (
        <>
          <circle cx="16" cy="16" r="8" />
          <Letters text="P" size={11} y={20} />
          <path d={BRAKE_ARCS} />
        </>
      );
    case "traction":
      return (
        <>
          <path d="M7 14l2.5-6h13l2.5 6v4.5H7z" />
          <path d="M10.5 11h11M9.5 18.5v2.5M22.5 18.5v2.5" />
          <path d="M11.5 29.5c-2.4-1.8 2.4-3.2 0-5.6M20.5 29.5c-2.4-1.8 2.4-3.2 0-5.6" />
        </>
      );
    case "epc":
      return <Letters text="EPC" size={10.5} y={19.5} />;
    case "gearbox":
      return (
        <>
          <circle cx="16" cy="16" r="7.5" />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => {
            const r = (deg * Math.PI) / 180;
            const x1 = 16 + Math.cos(r) * 7.5;
            const y1 = 16 + Math.sin(r) * 7.5;
            const x2 = 16 + Math.cos(r) * 10.5;
            const y2 = 16 + Math.sin(r) * 10.5;
            return (
              <path
                key={deg}
                d={`M${x1.toFixed(2)} ${y1.toFixed(2)}L${x2.toFixed(2)} ${y2.toFixed(2)}`}
                strokeWidth="2.6"
              />
            );
          })}
          <Bang x={16} top={11.5} bottom={16.5} />
        </>
      );
    case "key":
      return (
        <>
          <circle cx="9" cy="16" r="4.5" />
          <path d="M13.5 16H28M23.5 16v4M27.5 16v3" />
        </>
      );
    case "bulb":
      return (
        <>
          <path d="M16 4.5a7.5 7.5 0 0 0-4.2 13.7V21h8.4v-2.8A7.5 7.5 0 0 0 16 4.5z" />
          <path d="M12.5 24.5h7M13.5 27.5h5" />
          <Bang x={16} top={8} bottom={12.5} />
        </>
      );
    case "service":
      return (
        <path d="M21 4.5a6 6 0 0 0-5.6 8.1L5.8 22.2a2.5 2.5 0 0 0 3.6 3.6l9.6-9.6a6 6 0 0 0 8.1-5.6l-3.4 3.4-3.7-.9-.9-3.7z" />
      );
    case "info":
      return (
        <>
          <path d="M17 8c5.5 0 9 3.6 9 8s-3.5 8-9 8z" />
          <path d="M4.5 11h9M4.5 16h9M4.5 21h9" />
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
