import { useState } from "react";
import {
  Armchair,
  CalendarDays,
  Car,
  CarFront,
  ChevronRight,
  ClipboardCheck,
  Cog,
  DoorOpen,
  FileText,
  Fuel,
  Gauge,
  Leaf,
  List,
  PaintBucket,
  Settings2,
  ShieldCheck,
  Sparkles,
  Store,
  Users,
  Wrench,
  Zap,
  type LucideIcon,
} from "lucide-react";
import {
  BODY_LABELS,
  engineLabel,
  FUEL_LABELS,
  keySpecs,
  TRANSMISSION_LABELS,
  type ListingSpecs,
} from "@/lib/vehicleSpecs";

type Specs = Partial<ListingSpecs> & { mileage?: number | null };

/** The at-a-glance row under the title: year, miles, fuel, gearbox, engine, body. */
export function ListingSpecHighlights({ specs }: { specs: Specs }) {
  const items = [
    { icon: CalendarDays, label: "Year", text: specs.year ? String(specs.year) : null },
    {
      icon: Gauge,
      label: "Mileage",
      text: specs.mileage != null ? `${specs.mileage.toLocaleString("en-GB")} mi` : null,
    },
    { icon: Fuel, label: "Fuel", text: specs.fuel_type ? FUEL_LABELS[specs.fuel_type] : null },
    {
      icon: Cog,
      label: "Gearbox",
      text: specs.transmission
        ? (TRANSMISSION_LABELS[specs.transmission] ?? "").replace(/ \(.*\)/, "")
        : null,
    },
    { icon: Settings2, label: "Engine", text: engineLabel(specs.engine_size_cc) },
    { icon: CarFront, label: "Body", text: specs.body_type ? BODY_LABELS[specs.body_type] : null },
  ].filter((item): item is typeof item & { text: string } => !!item.text);
  if (items.length === 0) return null;
  // Big-car-site key facts: icon, value, label, in a tidy grid.
  return (
    <FactGrid
      facts={items.map((item) => ({ icon: item.icon, label: item.label, value: item.text }))}
    />
  );
}

/** How many of 6 columns each fact spans, so rows are always full (5 = 3 + 2). */
export function factSpans(count: number): number[] {
  if (count <= 0) return [];
  if (count === 1) return [6];
  if (count === 2 || count === 4) return Array<number>(count).fill(3);
  if (count === 5) return [2, 2, 2, 3, 3];
  return Array<number>(count).fill(2);
}

const SPAN = { 2: "col-span-2", 3: "col-span-3", 6: "col-span-6" } as Record<number, string>;

/** Key facts in a bordered grid: icon, value, small label. */
export function FactGrid({
  facts,
}: {
  facts: { icon: LucideIcon; label: string; value: string }[];
}) {
  if (facts.length === 0) return null;
  const spans = factSpans(facts.length);
  return (
    <ul className="mt-4 grid grid-cols-6 gap-px overflow-hidden rounded-2xl border border-border bg-border">
      {facts.map((f, i) => (
        <li
          key={f.label}
          className={`${SPAN[spans[i] ?? 2]} flex flex-col items-center gap-1 bg-card px-2 py-3 text-center`}
        >
          <f.icon className="size-5 text-muted-foreground" aria-hidden />
          <span className="break-words text-[14px] font-bold leading-tight">{f.value}</span>
          <span className="text-[11px] text-muted-foreground">{f.label}</span>
        </li>
      ))}
    </ul>
  );
}

const SPEC_ICONS: Record<string, LucideIcon> = {
  Mileage: Gauge,
  Year: CalendarDays,
  Fuel: Fuel,
  Body: CarFront,
  Gearbox: Cog,
  Engine: Settings2,
  Power: Zap,
  Doors: DoorOpen,
  Seats: Armchair,
  Colour: PaintBucket,
  Owners: Users,
  "MOT until": ClipboardCheck,
  History: Wrench,
  ULEZ: Leaf,
  "V5C logbook": FileText,
  Modified: Sparkles,
  Seller: Store,
};
// The facts buyers look for first; the rest sit behind "View all details".
const OVERVIEW_ORDER = ["Mileage", "Year", "Fuel", "Body", "Gearbox", "Engine", "Doors", "Seats"];

/** "Overview" card (icon, label, value in two columns) plus a buyer's checklist. */
export function ListingSpecSheet({ specs }: { specs: Specs }) {
  const [showAll, setShowAll] = useState(false);
  const all = keySpecs(specs);
  const rank = (label: string) => {
    const i = OVERVIEW_ORDER.indexOf(label);
    return i === -1 ? OVERVIEW_ORDER.length : i;
  };
  const ordered = [...all].sort((a, b) => rank(a.label) - rank(b.label));
  const overview = ordered.filter((row) => OVERVIEW_ORDER.includes(row.label));
  const primary = overview.length >= 4 ? overview : ordered.slice(0, 8);
  const extra = ordered.filter((row) => !primary.includes(row));
  const shown = showAll ? [...primary, ...extra] : primary;
  return (
    <section className="mt-6 space-y-4">
      {all.length > 1 && (
        <div className="rounded-xl border border-border bg-card p-4 sm:p-5">
          <h2 className="text-lg font-semibold">Overview</h2>
          <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-5">
            {shown.map((row) => {
              const Icon = SPEC_ICONS[row.label] ?? Car;
              return (
                <div key={row.label} className="flex items-start gap-3">
                  <Icon
                    className="mt-0.5 size-5 shrink-0 text-muted-foreground"
                    strokeWidth={1.75}
                  />
                  <div className="min-w-0">
                    <dt className="text-sm font-semibold">{row.label}</dt>
                    <dd className="text-sm text-muted-foreground">{row.value}</dd>
                  </div>
                </div>
              );
            })}
          </dl>
          {extra.length > 0 && (
            <button
              type="button"
              onClick={() => setShowAll((v) => !v)}
              className="mt-5 flex w-full items-center gap-3 border-t border-border pt-4 text-sm font-semibold"
            >
              <List className="size-5 text-muted-foreground" strokeWidth={1.75} />
              {showAll ? "Show less" : `View all details (${extra.length} more)`}
              <ChevronRight
                className={`ml-auto size-5 transition-transform ${showAll ? "-rotate-90" : ""}`}
              />
            </button>
          )}
          <p className="mt-3 text-xs text-muted-foreground">
            Details are supplied by the seller and haven't been checked by RevMate.
          </p>
        </div>
      )}
      <div className="rounded-lg border border-border bg-muted/40 p-4 text-sm">
        <p className="flex items-center gap-1.5 font-semibold">
          <ShieldCheck className="size-4 text-primary" /> Before you buy
        </p>
        <ul className="mt-2 space-y-1 text-muted-foreground">
          <li>
            • Check the{" "}
            <a
              href="https://www.gov.uk/check-mot-history"
              target="_blank"
              rel="noreferrer"
              className="font-medium text-foreground underline"
            >
              MOT history on GOV.UK
            </a>{" "}
            (free) and get a history check for finance, theft and write-offs.
          </li>
          <li>• See the car and the V5C logbook at the seller's address before paying anything.</li>
          <li>• Never send a deposit for a car you haven't seen.</li>
        </ul>
      </div>
    </section>
  );
}
