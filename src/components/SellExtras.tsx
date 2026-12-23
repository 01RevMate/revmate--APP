import { RevMeter } from "@/components/RevMeter";
import { revLevel } from "@/lib/revLevel";
import { useEffect, useState } from "react";
import {
  CheckCircle2,
  Circle,
  ClipboardCheck,
  Loader2,
  LocateFixed,
  MapPin,
  Search,
} from "lucide-react";
import { toast } from "sonner";
import {
  CONDITION_LABELS,
  lookupDistrict,
  PART_CATEGORY_LABELS,
  type PartDetails,
  type PlaceFix,
  type QualityCheck,
  type RunningCosts,
} from "@/lib/marketDeals";
import { describeLocationError } from "@/lib/geolocation";
import { getCurrentArea } from "@/lib/locationArea";

const input = "w-full rounded-md border border-input bg-background px-3 py-2 text-sm";

/** Postcode → district + rough location, so buyers can search by distance. */
export function LocationField({
  value,
  onChange,
  onTown,
}: {
  value: PlaceFix | null;
  onChange: (place: PlaceFix | null) => void;
  onTown?: (town: string) => void;
}) {
  const [text, setText] = useState(value?.district ?? "");
  const [busy, setBusy] = useState(false);
  const [locating, setLocating] = useState(false);
  useEffect(() => {
    if (value?.district) setText(value.district);
  }, [value?.district]);

  async function find() {
    if (!text.trim()) {
      onChange(null);
      return;
    }
    setBusy(true);
    try {
      const place = await lookupDistrict(text);
      onChange(place);
      setText(place.district);
      if (place.town) onTown?.(place.town);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't find that postcode");
    } finally {
      setBusy(false);
    }
  }

  async function locate() {
    setLocating(true);
    try {
      const place = await getCurrentArea();
      onChange(place);
      setText(place.district);
      if (place.town) onTown?.(place.town);
    } catch (err) {
      const problem = describeLocationError(err);
      toast.error(problem.title, { description: problem.help, duration: 10000 });
    } finally {
      setLocating(false);
    }
  }

  return (
    <div className="space-y-1.5">
      <span className="text-sm font-medium">Your postcode</span>
      <div className="flex gap-2">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          onBlur={() =>
            void (text.trim() && text.trim().toUpperCase() !== value?.district && find())
          }
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              void find();
            }
          }}
          placeholder="e.g. LS6 2AB or LS6"
          maxLength={8}
          autoComplete="postal-code"
          className={`${input} flex-1 uppercase placeholder:normal-case`}
        />
        <button
          type="button"
          onClick={() => void find()}
          disabled={busy}
          className="inline-flex items-center gap-1.5 rounded-md border border-input px-3 text-sm font-medium hover:bg-accent disabled:opacity-50"
        >
          {busy ? <Loader2 className="size-4 animate-spin" /> : <Search className="size-4" />}
          Find
        </button>
      </div>
      <button
        type="button"
        onClick={() => void locate()}
        disabled={busy || locating}
        className="flex min-h-10 items-center gap-2 rounded-md border border-input px-3 py-2 text-sm font-medium hover:bg-accent disabled:opacity-50"
      >
        {locating ? (
          <Loader2 className="size-4 animate-spin" />
        ) : (
          <LocateFixed className="size-4" />
        )}
        {locating ? "Finding your area…" : "Use my location"}
      </button>
      <p className="text-xs text-muted-foreground">
        Your browser will ask permission. Only the postcode area is used on the advert.
      </p>
      {value ? (
        <p className="flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
          <MapPin className="size-3.5" /> Shown as {value.district}
          {value.town ? ` · ${value.town}` : ""} — buyers see roughly how far away it is
        </p>
      ) : (
        <p className="text-xs text-muted-foreground">
          Only the first half (like LS6) is kept, so buyers can search near them. Never your
          address.
        </p>
      )}
    </div>
  );
}

export function PartDetailsFields({
  value,
  onChange,
}: {
  value: PartDetails;
  onChange: (value: PartDetails) => void;
}) {
  const set = (patch: Partial<PartDetails>) => onChange({ ...value, ...patch });
  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <span className="text-sm font-medium">Category</span>
        <div className="flex flex-wrap gap-1.5">
          {Object.entries(PART_CATEGORY_LABELS).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => set({ part_category: value.part_category === id ? null : id })}
              className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${value.part_category === id ? "border-transparent bg-foreground text-background" : "border-border hover:bg-accent"}`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <div className="space-y-1.5">
        <span className="text-sm font-medium">Condition</span>
        <div className="grid grid-cols-3 gap-2">
          {Object.entries(CONDITION_LABELS).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => set({ item_condition: id })}
              className={`rounded-md border px-3 py-2 text-sm font-medium ${value.item_condition === id ? "border-primary bg-primary/10 text-primary" : "border-border hover:bg-accent"}`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <div className="space-y-2">
        <span className="text-sm font-medium">How can buyers get it?</span>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={value.collection_available}
            onChange={(e) => set({ collection_available: e.target.checked })}
            className="size-4 accent-primary"
          />
          Collection
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={value.postage_available}
            onChange={(e) => set({ postage_available: e.target.checked })}
            className="size-4 accent-primary"
          />
          I can post it
        </label>
        {value.postage_available && (
          <label className="ml-6 flex items-center gap-2 text-sm">
            Postage £
            <input
              type="number"
              min="0"
              max="1000"
              value={value.postage_price ?? ""}
              onChange={(e) =>
                set({ postage_price: e.target.value === "" ? null : Number(e.target.value) })
              }
              placeholder="0 = free"
              className="w-28 rounded-md border border-input bg-background px-2 py-1.5 text-sm"
            />
          </label>
        )}
      </div>
    </div>
  );
}

export function RunningCostFields({
  value,
  onChange,
}: {
  value: RunningCosts;
  onChange: (value: RunningCosts) => void;
}) {
  const num = (v: string) => (v === "" ? null : Number(v));
  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-medium">Running costs (optional)</legend>
      <div className="grid grid-cols-3 gap-2">
        <label className="text-xs text-muted-foreground">
          MPG
          <input
            type="number"
            min="1"
            max="300"
            step="0.1"
            value={value.mpg ?? ""}
            onChange={(e) => onChange({ ...value, mpg: num(e.target.value) })}
            className={`mt-1 ${input}`}
          />
        </label>
        <label className="text-xs text-muted-foreground">
          CO₂ (g/km)
          <input
            type="number"
            min="0"
            max="600"
            value={value.co2_gkm ?? ""}
            onChange={(e) => onChange({ ...value, co2_gkm: num(e.target.value) })}
            className={`mt-1 ${input}`}
          />
        </label>
        <label className="text-xs text-muted-foreground">
          Insurance group
          <input
            type="number"
            min="1"
            max="50"
            value={value.insurance_group ?? ""}
            onChange={(e) => onChange({ ...value, insurance_group: num(e.target.value) })}
            className={`mt-1 ${input}`}
          />
        </label>
      </div>
      <p className="text-xs text-muted-foreground">
        CO₂ is on the V5C logbook. Buyers use these to work out what it'll cost to run.
      </p>
    </fieldset>
  );
}

/** A live rev meter with the next one or two things that would push it up. */
export function ListingQualityMeter({ score, checks }: { score: number; checks: QualityCheck[] }) {
  return <StrengthGauge score={score} checks={checks} title="Advert strength" />;
}

/**
 * The rev meter plus, at most, the two biggest things still missing, so it
 * never turns into a long checklist.
 */
export function StrengthGauge({
  score,
  checks,
  title,
  children,
}: {
  score: number;
  checks: QualityCheck[];
  title: string;
  children?: React.ReactNode;
}) {
  const level = revLevel(score);
  const next = checks
    .filter((c) => !c.done)
    .sort((a, b) => b.points - a.points)
    .slice(0, 2);
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-border bg-card p-3">
      <RevMeter score={score} size={60} label={title} />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold">
          {title}: <span className={level.tone}>{level.word}</span>
        </p>
        {next.length > 0 ? (
          <ul className="mt-0.5 space-y-0.5 text-xs text-muted-foreground">
            {next.map((c) => (
              <li key={c.label}>
                Add {c.label.charAt(0).toLowerCase() + c.label.slice(1)}{" "}
                <span className="font-semibold text-foreground">+{c.points}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-0.5 text-xs text-muted-foreground">Everything buyers look for. 🏁</p>
        )}
        {children}
      </div>
    </div>
  );
}
