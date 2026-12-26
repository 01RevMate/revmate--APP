import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ChevronRight, X } from "lucide-react";
import { nextStep, progressPercent, type ProgressStep } from "@/lib/profileProgress";
import { personalGet, personalSet } from "@/lib/accountFence";

const SNOOZE_KEY = "revmate:profile-progress-snooze";
const SNOOZE_DAYS = 7;

/**
 * Your own profile only: a ring with how complete it is and one next step.
 * "Not now" hides it for a week on this device. Gone once everything's done.
 */
export function ProfileProgress({ steps, onEdit }: { steps: ProgressStep[]; onEdit: () => void }) {
  const [snoozed, setSnoozed] = useState(true);
  useEffect(() => {
    try {
      const until = Number(personalGet(SNOOZE_KEY) ?? 0);
      setSnoozed(until > Date.now());
    } catch {
      setSnoozed(false);
    }
  }, []);
  const next = nextStep(steps);
  if (!next || snoozed) return null;
  const pct = progressPercent(steps);
  const r = 20;
  const c = 2 * Math.PI * r;

  const action =
    next.id === "car" || next.id === "car_photo" ? (
      <Link to="/garage" className={BTN}>
        {next.label} <ChevronRight className="size-4" />
      </Link>
    ) : next.id === "post" ? (
      <Link to="/" search={{ view: "community", compose: true } as never} className={BTN}>
        {next.label} <ChevronRight className="size-4" />
      </Link>
    ) : (
      <button type="button" onClick={onEdit} className={BTN}>
        {next.label} <ChevronRight className="size-4" />
      </button>
    );

  return (
    <section className="panel-in mt-4 flex items-center gap-3 rounded-2xl border border-border bg-card p-3">
      <div className="relative size-14 shrink-0">
        <svg viewBox="0 0 48 48" className="size-14 -rotate-90">
          <circle cx="24" cy="24" r={r} fill="none" strokeWidth="5" className="stroke-muted" />
          <circle
            cx="24"
            cy="24"
            r={r}
            fill="none"
            strokeWidth="5"
            strokeLinecap="round"
            className="stroke-primary transition-[stroke-dashoffset] duration-700"
            strokeDasharray={c}
            strokeDashoffset={c * (1 - pct / 100)}
          />
        </svg>
        <span className="absolute inset-0 flex items-center justify-center text-xs font-bold">
          {pct}%
        </span>
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold">Finish your profile</p>
        <p className="text-xs text-muted-foreground">{next.why}</p>
        <div className="mt-1.5">{action}</div>
      </div>
      <button
        type="button"
        aria-label="Not now"
        onClick={() => {
          try {
            personalSet(SNOOZE_KEY, String(Date.now() + SNOOZE_DAYS * 86_400_000));
          } catch {
            /* private mode: just hide for now */
          }
          setSnoozed(true);
        }}
        className="flex size-8 shrink-0 items-center justify-center self-start rounded-full text-muted-foreground hover:bg-muted"
      >
        <X className="size-4" />
      </button>
    </section>
  );
}

const BTN =
  "inline-flex min-h-9 items-center gap-1 rounded-full bg-primary px-3 text-sm font-semibold text-primary-foreground active:scale-95";
