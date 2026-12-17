import { useMemo, useState, type ReactNode } from "react";
import { ChevronsUpDown } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { MarketListing } from "@/lib/marketplace";
import { BODY_LABELS, FUEL_LABELS } from "@/lib/vehicleSpecs";
import {
  listingMake,
  listingModel,
  matchesCarFilters,
  NO_CAR_FILTERS,
  sameText,
  type CarFilters,
} from "@/lib/carFilters";

const MILEAGE_STEPS = [10000, 20000, 30000, 50000, 75000, 100000, 150000];

/**
 * The "all filters" panel: makes and models come from what's actually for
 * sale (with counts), so nobody picks a filter that returns nothing.
 */
export function CarFiltersSheet({
  open,
  onOpenChange,
  listings,
  value,
  onApply,
  detailed,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  listings: MarketListing[];
  value: CarFilters;
  onApply: (filters: CarFilters) => void;
  /** Fuel, gearbox, body etc. need 0043_listing_details.sql. */
  detailed: boolean;
}) {
  const [draft, setDraft] = useState(value);
  const set = (patch: Partial<CarFilters>) => setDraft((d) => ({ ...d, ...patch }));
  const cars = useMemo(() => listings.filter((l) => l.type === "car"), [listings]);

  const makes = useMemo(() => {
    const counts = new Map<string, number>();
    for (const l of cars) {
      const make = listingMake(l);
      if (make) counts.set(make, (counts.get(make) ?? 0) + 1);
    }
    return [...counts.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  }, [cars]);
  const models = useMemo(() => {
    if (!draft.make) return [];
    const counts = new Map<string, number>();
    for (const l of cars) {
      if (!sameText(listingMake(l), draft.make)) continue;
      const model = listingModel(l);
      if (model) counts.set(model, (counts.get(model) ?? 0) + 1);
    }
    return [...counts.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  }, [cars, draft.make]);
  const matching = cars.filter((l) => matchesCarFilters(l, draft)).length;
  const thisYear = new Date().getFullYear();
  const years = Array.from({ length: 50 }, (_, i) => thisYear + 1 - i);
  const count = (Object.keys(NO_CAR_FILTERS) as (keyof CarFilters)[]).filter(
    (k) => draft[k] !== NO_CAR_FILTERS[k],
  ).length;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (next) setDraft(value);
        onOpenChange(next);
      }}
    >
      <DialogContent variant="sheet" className="gap-0 pb-0 sm:max-w-lg sm:pb-0">
        <DialogHeader className="pb-4">
          <DialogTitle>Filter cars</DialogTitle>
          <DialogDescription>Narrow down the cars for sale on RevMate.</DialogDescription>
        </DialogHeader>
        <div className="space-y-5 pb-4">
          <Group title="Car">
            <PickRow label="Make">
              <select
                aria-label="Make"
                value={draft.make}
                onChange={(e) => set({ make: e.target.value, model: "" })}
                className={PICK}
              >
                <option value="">Any</option>
                {makes.map(([make, n]) => (
                  <option key={make} value={make}>
                    {make} ({n})
                  </option>
                ))}
              </select>
            </PickRow>
            <PickRow label="Model" muted={!draft.make}>
              <select
                aria-label="Model"
                value={draft.model}
                disabled={!draft.make}
                onChange={(e) => set({ model: e.target.value })}
                className={PICK}
              >
                <option value="">{draft.make ? "Any" : "Pick a make first"}</option>
                {models.map(([model, n]) => (
                  <option key={model} value={model}>
                    {model} ({n})
                  </option>
                ))}
              </select>
            </PickRow>
            <PickRow label="Year from">
              <select
                aria-label="Year from"
                value={draft.yearFrom}
                onChange={(e) => set({ yearFrom: e.target.value })}
                className={PICK}
              >
                <option value="">Any</option>
                {years.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </PickRow>
            <PickRow label="Year to">
              <select
                aria-label="Year to"
                value={draft.yearTo}
                onChange={(e) => set({ yearTo: e.target.value })}
                className={PICK}
              >
                <option value="">Any</option>
                {years.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </PickRow>
            <PickRow label="Max mileage">
              <select
                aria-label="Maximum mileage"
                value={draft.maxMileage}
                onChange={(e) => set({ maxMileage: e.target.value })}
                className={PICK}
              >
                <option value="">Any</option>
                {MILEAGE_STEPS.map((m) => (
                  <option key={m} value={m}>
                    Up to {m.toLocaleString("en-GB")}
                  </option>
                ))}
              </select>
            </PickRow>
          </Group>

          {detailed && (
            <>
              <ChipGroup
                label="Gearbox"
                value={draft.gearbox}
                options={{ manual: "Manual", automatic: "Automatic" }}
                onChange={(gearbox) => set({ gearbox: gearbox as CarFilters["gearbox"] })}
              />
              <ChipGroup
                label="Fuel"
                value={draft.fuel}
                options={FUEL_LABELS}
                onChange={(fuel) => set({ fuel })}
              />
              <ChipGroup
                label="Body type"
                value={draft.body}
                options={BODY_LABELS}
                onChange={(body) => set({ body })}
              />
              <ChipGroup
                label="Seller"
                value={draft.seller}
                options={{ private: "Private", trade: "Trade" }}
                onChange={(seller) => set({ seller: seller as CarFilters["seller"] })}
              />
              <Group title="More">
                <SwitchRow
                  label="ULEZ compliant only"
                  checked={draft.ulezOnly}
                  onChange={(ulezOnly) => set({ ulezOnly })}
                />
                <SwitchRow
                  label="One previous owner or fewer"
                  checked={draft.firstOwnerOnly}
                  onChange={(firstOwnerOnly) => set({ firstOwnerOnly })}
                />
              </Group>
            </>
          )}
        </div>
        <div className="sticky bottom-0 -mx-6 flex items-center gap-2 border-t border-black/5 bg-background/80 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-xl dark:border-white/10 dark:bg-neutral-900/80">
          <button
            type="button"
            onClick={() => setDraft(NO_CAR_FILTERS)}
            disabled={count === 0}
            className="min-h-11 rounded-full px-4 text-sm font-semibold text-primary disabled:text-muted-foreground"
          >
            Clear{count > 0 ? ` (${count})` : ""}
          </button>
          <button
            type="button"
            onClick={() => {
              onApply(draft);
              onOpenChange(false);
            }}
            className="min-h-11 flex-1 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-sm active:scale-[0.98] dark:shadow-[0_0_20px_-4px_rgba(255,255,255,0.25)]"
          >
            Show {matching} {matching === 1 ? "car" : "cars"}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/** Native select styled as the value side of an iOS settings row. */
const PICK =
  "min-w-0 max-w-[60%] cursor-pointer appearance-none truncate bg-transparent py-3 pr-6 text-right text-[15px] text-muted-foreground outline-none disabled:cursor-not-allowed";

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h3 className="mb-1.5 px-4 text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {title}
      </h3>
      <div className="divide-y divide-black/5 overflow-hidden rounded-2xl bg-black/[0.04] dark:divide-white/10 dark:bg-white/[0.06]">
        {children}
      </div>
    </section>
  );
}

function PickRow({
  label,
  muted,
  children,
}: {
  label: string;
  muted?: boolean;
  children: ReactNode;
}) {
  return (
    <div
      className={`relative flex items-center justify-between gap-3 pl-4 pr-3 ${muted ? "opacity-60" : ""}`}
    >
      <span className="shrink-0 text-[15px]">{label}</span>
      {children}
      <ChevronsUpDown
        aria-hidden
        className="pointer-events-none absolute right-3 size-4 text-muted-foreground/70"
      />
    </div>
  );
}

function SwitchRow({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="flex min-h-12 w-full cursor-pointer items-center justify-between gap-3 px-4 text-[15px]">
      <span className="min-w-0 flex-1">{label}</span>
      <Switch checked={checked} onCheckedChange={onChange} aria-label={label} />
    </label>
  );
}

function ChipGroup({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: Record<string, string>;
  onChange: (value: string) => void;
}) {
  return (
    <section>
      <h3 className="mb-1.5 px-4 text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </h3>
      <div className="flex flex-wrap gap-2">
        {Object.entries(options).map(([id, text]) => (
          <button
            key={id}
            type="button"
            aria-pressed={value === id}
            onClick={() => onChange(value === id ? "" : id)}
            className={`min-h-9 rounded-full px-4 text-sm font-medium transition-colors ${
              value === id
                ? "bg-primary text-primary-foreground shadow-sm dark:shadow-[0_0_14px_-3px_rgba(255,255,255,0.35)]"
                : "bg-black/[0.05] text-foreground hover:bg-black/[0.08] dark:bg-white/[0.08]"
            }`}
          >
            {text}
          </button>
        ))}
      </div>
    </section>
  );
}
