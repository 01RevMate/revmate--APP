import { BadgeCheck, Scale, TrendingUp } from "lucide-react";
import { formatPrice } from "@/lib/marketplace";
import type { PriceGuide } from "@/lib/marketDeals";

const TONES = {
  good: { className: "bg-emerald-600/10 text-emerald-700 dark:text-emerald-400", Icon: BadgeCheck },
  fair: { className: "bg-sky-600/10 text-sky-700 dark:text-sky-400", Icon: Scale },
  high: { className: "bg-amber-500/15 text-amber-700 dark:text-amber-400", Icon: TrendingUp },
} as const;

/** RevMate's price guide: how the price compares with similar cars listed here. */
export function PriceGuideBadge({
  guide,
  compact = false,
  price,
}: {
  guide: PriceGuide;
  compact?: boolean;
  /** The asking price, to place the marker on the Good / Fair / High scale. */
  price?: number | null | undefined;
}) {
  const { className, Icon } = TONES[guide.tone];
  if (compact) {
    return (
      <span
        className={`mt-0.5 inline-flex w-fit items-center gap-0.5 rounded px-1.5 py-0.5 text-[10px] font-bold ${className}`}
      >
        <Icon className="size-3" /> {guide.label}
      </span>
    );
  }
  // Auto Trader style scale: Good up to 8% under the typical price, Fair within
  // 8%, High above. The marker sits where this car's price falls (±20% shown).
  const ratio = price ? price / guide.typical : null;
  const at = ratio == null ? null : Math.max(3, Math.min(97, ((ratio - 0.8) / 0.4) * 100));
  return (
    <div className="mt-3 rounded-2xl border border-border bg-card p-3 text-sm">
      <p
        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-bold ${className}`}
      >
        <Icon className="size-4" /> {guide.label}
      </p>
      {at != null && (
        <div className="mt-3" aria-hidden>
          <div className="relative grid h-2 grid-cols-[30%_40%_30%] gap-0.5">
            <span className="rounded-l-full bg-emerald-500" />
            <span className="bg-sky-500" />
            <span className="rounded-r-full bg-amber-500" />
            <span
              className="absolute -top-1 size-4 -translate-x-1/2 rounded-full border-[3px] border-background bg-foreground shadow"
              style={{ left: `${at}%` }}
            />
          </div>
          <div className="mt-1.5 grid grid-cols-[30%_40%_30%] text-[11px] font-medium text-muted-foreground">
            <span>Good</span>
            <span className="text-center">Fair</span>
            <span className="text-right">High</span>
          </div>
        </div>
      )}
      <p className="mt-2 text-xs text-muted-foreground">
        Similar cars on RevMate are around {formatPrice(guide.typical)} ({guide.compared} listed
        now). A guide only: condition, history and spec matter too.
      </p>
    </div>
  );
}
