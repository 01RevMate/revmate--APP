import { CircleCheck, CircleOff, Wrench } from "lucide-react";
import { CAR_CONDITION_INFO, type CarCondition } from "@/lib/carCondition";

const OPTIONS: {
  id: CarCondition | null;
  label: string;
  hint: string;
  icon: typeof Wrench;
  on: string;
}[] = [
  {
    id: null,
    label: "Drives fine",
    hint: "Runs and drives",
    icon: CircleCheck,
    on: "border-emerald-500 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  },
  {
    id: "spares_repairs",
    label: "Spares or repairs",
    hint: CAR_CONDITION_INFO.spares_repairs.hint,
    icon: Wrench,
    on: "border-amber-500 bg-amber-500/10 text-amber-700 dark:text-amber-300",
  },
  {
    id: "non_runner",
    label: "Non-runner",
    hint: CAR_CONDITION_INFO.non_runner.hint,
    icon: CircleOff,
    on: "border-red-500 bg-red-500/10 text-red-700 dark:text-red-300",
  },
];

/** "How does it run?" Three big tiles; the advert gets a badge from it. */
export function CarConditionPicker({
  value,
  onChange,
}: {
  value: CarCondition | null;
  onChange: (value: CarCondition | null) => void;
}) {
  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-semibold">How does it run?</legend>
      <div className="grid grid-cols-3 gap-2" role="radiogroup">
        {OPTIONS.map(({ id, label, hint, icon: Icon, on }) => {
          const active = value === id;
          return (
            <button
              key={label}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => onChange(id)}
              className={`flex min-h-[5.5rem] flex-col items-center justify-center gap-1 rounded-2xl border-2 px-1.5 py-2 text-center transition-all duration-200 active:scale-95 ${active ? `${on} scale-[1.02] shadow-sm` : "border-border bg-card text-foreground"}`}
            >
              <Icon
                className={`size-6 transition-transform duration-300 ${active ? "scale-110" : ""}`}
                aria-hidden
              />
              <span className="text-xs font-bold leading-tight">{label}</span>
              <span className="text-[10.5px] leading-tight text-muted-foreground">{hint}</span>
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

/** The badge shown on advert cards and the advert page. */
export function CarConditionBadge({
  condition,
  size = "sm",
  className = "",
}: {
  condition: CarCondition;
  size?: "sm" | "lg";
  className?: string;
}) {
  const info = CAR_CONDITION_INFO[condition];
  const Icon = condition === "non_runner" ? CircleOff : Wrench;
  return size === "lg" ? (
    <div className={`flex items-center gap-3 rounded-2xl px-4 py-3 ${info.tone} ${className}`}>
      <Icon className="size-6 shrink-0" aria-hidden />
      <div>
        <p className="font-bold leading-tight">{info.label}</p>
        <p className="text-sm opacity-90">{info.hint}. Priced and sold as seen.</p>
      </div>
    </div>
  ) : (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold shadow-sm ${info.tone} ${className}`}
    >
      <Icon className="size-3" aria-hidden />
      {info.short}
    </span>
  );
}
