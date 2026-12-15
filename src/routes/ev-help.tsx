import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import {
  BatteryWarning,
  ChevronDown,
  CreditCard,
  Home,
  MapPin,
  PlugZap,
  Truck,
  Users,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import { seo } from "@/lib/seo";
import { CHARGER_HELP } from "@/lib/evHelp";

export const Route = createFileRoute("/ev-help")({
  head: () =>
    seo({
      title: "EV help: charger not working, card reader down, car problems — RevMate",
      description:
        "Quick fixes when a public EV charger won't start, won't take your card or charges slowly, plus help with EV faults and finding recovery that can take an electric car.",
      path: "/ev-help",
    }),
  component: EvHelpPage,
});

const ICONS: Record<string, LucideIcon> = {
  payment: CreditCard,
  wont_start: PlugZap,
  slow: BatteryWarning,
  broken: Wrench,
  blocked: MapPin,
  queue: Users,
};

/** EV help in one place: what to do at a charger, with the car, and if you're stuck. */
function EvHelpPage() {
  const [open, setOpen] = useState<string | null>("payment");
  return (
    <main className="mx-auto max-w-2xl px-4 pb-10 pt-5">
      <h1 className="text-2xl font-bold tracking-tight">EV help</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Charger not playing ball, car showing a warning, or stuck? Start here.
      </p>

      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Shortcut
          to="/ev-chargers"
          icon={MapPin}
          label="Find a charger"
          sub="With driver reports"
        />
        <Shortcut
          to="/diagnose"
          search={{ power: "electric" }}
          icon={Wrench}
          label="Car problem"
          sub="Step-by-step for EVs"
        />
        <Shortcut
          to="/businesses"
          search={{ need: "recovery", q: "EV" }}
          icon={Truck}
          label="Broken down"
          sub="Recovery for EVs"
        />
        <Shortcut
          to="/ev-chargers/community"
          icon={Home}
          label="Home chargers"
          sub="Charge at a member's"
        />
      </div>

      <h2 className="mt-7 text-lg font-bold">At a public charger</h2>
      <p className="text-sm text-muted-foreground">Tap what's happening for quick things to try.</p>
      <ul className="mt-2 divide-y divide-border overflow-hidden rounded-2xl border border-border">
        {CHARGER_HELP.map((h) => {
          const Icon = ICONS[h.id] ?? Wrench;
          const isOpen = open === h.id;
          return (
            <li key={h.id}>
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpen(isOpen ? null : h.id)}
                className="flex min-h-12 w-full items-center gap-3 px-4 py-3 text-left font-semibold hover:bg-accent"
              >
                <Icon className="size-5 shrink-0 text-primary" aria-hidden />
                <span className="flex-1">{h.title}</span>
                <ChevronDown
                  className={`size-4 shrink-0 transition-transform ${isOpen ? "rotate-180" : ""}`}
                  aria-hidden
                />
              </button>
              {isOpen && (
                <ol className="list-decimal space-y-1.5 px-4 pb-4 pl-12 text-sm">
                  {h.steps.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ol>
              )}
            </li>
          );
        })}
      </ul>
      <p className="mt-2 text-sm">
        Found a charger that isn't working?{" "}
        <Link
          to="/ev-chargers"
          className="font-semibold text-primary underline-offset-2 hover:underline"
        >
          Report it on the map
        </Link>{" "}
        so the next driver knows. Reports are anonymous.
      </p>

      <h2 className="mt-7 text-lg font-bold">Your rights at public chargers</h2>
      <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm">
        <li>Rapid chargers (50 kW and over) should let you pay by contactless card.</li>
        <li>Public chargers should show clear prices in pence per kWh before you start.</li>
        <li>
          Operators must run a free helpline that's open 24 hours a day. The number is on the
          charger.
        </li>
      </ul>
      <p className="mt-2 text-xs text-muted-foreground">
        From the UK's Public Charge Point Regulations 2023. If a problem isn't sorted by the
        operator, tell them you'll report it to the Office for Product Safety and Standards (OPSS),
        which enforces the rules.
      </p>

      <h2 className="mt-7 text-lg font-bold">Problem with the car?</h2>
      <p className="mt-1 text-sm">
        Warning light, won't go into Ready, 12V battery flat, turtle mode or a whine?{" "}
        <Link
          to="/diagnose"
          search={{ power: "electric" }}
          className="font-semibold text-primary underline-offset-2 hover:underline"
        >
          Run the EV diagnosis
        </Link>
        . It only suggests things an electric car can actually have, and tells you how urgent each
        one is.
      </p>
      <p className="mt-2 text-sm">
        Or{" "}
        <Link
          to="/issues"
          className="font-semibold text-primary underline-offset-2 hover:underline"
        >
          browse problems other owners have fixed
        </Link>
        .
      </p>

      <h2 className="mt-7 text-lg font-bold">Stuck or out of charge?</h2>
      <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm">
        <li>
          Most electric cars shouldn't be towed with their wheels on the road. Ask for a flatbed or
          wheel dollies.
        </li>
        <li>Tell recovery it's an electric car, and the make and model, when you call.</li>
        <li>
          <Link
            to="/businesses"
            search={{ need: "recovery", q: "EV" }}
            className="font-semibold text-primary underline-offset-2 hover:underline"
          >
            Find recovery that can take an EV
          </Link>
        </li>
      </ul>
    </main>
  );
}

function Shortcut({
  to,
  search,
  icon: Icon,
  label,
  sub,
}: {
  to: "/ev-chargers" | "/diagnose" | "/businesses" | "/ev-chargers/community";
  search?: Record<string, string>;
  icon: LucideIcon;
  label: string;
  sub: string;
}) {
  return (
    <Link
      to={to}
      search={search as never}
      className="flex flex-col gap-1 rounded-2xl border border-border bg-card p-3 hover:bg-accent"
    >
      <Icon className="size-6 text-primary" aria-hidden />
      <span className="font-semibold leading-tight">{label}</span>
      <span className="text-xs text-muted-foreground">{sub}</span>
    </Link>
  );
}
