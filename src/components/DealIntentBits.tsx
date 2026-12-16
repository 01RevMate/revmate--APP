import { ArrowLeftRight, Check } from "lucide-react";
import { INTENT_CHOICES, INTENT_INFO, type DealIntent } from "@/lib/dealIntent";

/** Small coloured label: For sale / Sale or swap / Swap only / Just looking. */
export function IntentBadge({
  intent,
  className = "",
}: {
  intent: DealIntent;
  className?: string;
}) {
  const info = INTENT_INFO[intent];
  return (
    <span
      className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide shadow-sm ${info.badge} ${className}`}
    >
      {intent !== "sale" && <ArrowLeftRight className="size-2.5" />}
      {info.label}
    </span>
  );
}

/** Four big, plain choices for what the advert is for. */
export function IntentPicker({
  value,
  onChange,
}: {
  value: DealIntent;
  onChange: (intent: DealIntent) => void;
}) {
  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-medium">What's this advert for?</legend>
      <div className="grid grid-cols-2 gap-2">
        {INTENT_CHOICES.map((intent) => {
          const info = INTENT_INFO[intent];
          const on = value === intent;
          return (
            <button
              key={intent}
              type="button"
              aria-pressed={on}
              onClick={() => onChange(intent)}
              className={`relative flex min-h-16 flex-col items-start justify-center rounded-xl border-2 px-3 py-2 text-left transition-colors ${on ? "border-primary bg-primary/5" : "border-border bg-card"}`}
            >
              <span className="flex items-center gap-1.5 text-sm font-semibold">
                <span className={`size-2.5 shrink-0 rounded-full ${info.dot}`} />
                {info.label}
              </span>
              <span className="mt-0.5 text-xs text-muted-foreground">{info.hint}</span>
              {on && <Check className="absolute right-2 top-2 size-4 text-primary" aria-hidden />}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
