import { Link } from "@tanstack/react-router";
import { ArrowLeftRight, BadgePoundSterling, CalendarDays, Fuel } from "lucide-react";

const PLACES = [
  { icon: BadgePoundSterling, title: "For sale", to: "/marketplace", colour: "bg-[#ff9500]" },
  { icon: ArrowLeftRight, title: "Swaps", to: "/swaps", colour: "bg-[#af52de]" },
  { icon: CalendarDays, title: "Meets", to: "/meets", colour: "bg-[#32ade6]" },
  { icon: Fuel, title: "Fuel", to: "/fuel-prices", colour: "bg-[#34c759]" },
] as const;

/** Shown instead of a bare "no posts" line, so a quiet feed still has somewhere to go. */
export function QuietFeed({ onWrite }: { onWrite?: (() => void) | undefined }) {
  return (
    <div className="mx-3 rounded-3xl bg-card p-5 sm:mx-0">
      <p className="text-base font-semibold">It's quiet here right now</p>
      <p className="mt-1 text-sm text-muted-foreground">
        Have a look around RevMate, or start the conversation yourself.
      </p>
      <ul className="mt-4 grid grid-cols-2 gap-2">
        {PLACES.map(({ icon: Icon, title, to, colour }) => (
          <li key={title}>
            <Link
              to={to}
              className="flex min-h-12 items-center gap-2.5 rounded-2xl border border-border bg-background px-3 text-sm font-semibold active:scale-[0.98]"
            >
              <span
                className={`flex size-8 shrink-0 items-center justify-center rounded-full text-white ${colour}`}
              >
                <Icon className="size-4" />
              </span>
              <span className="min-w-0 flex-1 truncate">{title}</span>
            </Link>
          </li>
        ))}
      </ul>
      {onWrite && (
        <button
          type="button"
          onClick={onWrite}
          className="mt-4 flex min-h-11 w-full items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground"
        >
          Write the first post
        </button>
      )}
    </div>
  );
}
