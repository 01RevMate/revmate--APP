import { CalendarCheck, Camera, Gauge, Receipt, ShieldCheck, Wrench } from "lucide-react";

type Car = {
  created_at: string;
  mileage: number | null;
  mot_due: string | null;
  tax_due: string | null;
};

function dueText(date: string | null) {
  if (!date) return null;
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return null;
  const nice = d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  return d.getTime() < Date.now()
    ? { text: `Ran out ${nice}`, ok: false }
    : { text: `Until ${nice}`, ok: true };
}

/**
 * The car's CV at a glance: MOT, tax, miles, mods, photos and how long it's
 * been on RevMate. Only rows with real data show; nothing is guessed.
 */
export function GarageCarCv({ car, mods, photos }: { car: Car; mods: number; photos: number }) {
  const mot = dueText(car.mot_due);
  const tax = dueText(car.tax_due);
  const since = new Date(car.created_at).toLocaleDateString("en-GB", {
    month: "short",
    year: "numeric",
  });
  const rows = [
    mot && { icon: ShieldCheck, label: "MOT", value: mot.text, ok: mot.ok },
    tax && { icon: Receipt, label: "Tax", value: tax.text, ok: tax.ok },
    car.mileage != null && {
      icon: Gauge,
      label: "Miles",
      value: car.mileage.toLocaleString("en-GB"),
      ok: true,
    },
    mods > 0 && { icon: Wrench, label: "Mods", value: String(mods), ok: true },
    photos > 0 && { icon: Camera, label: "Photos", value: String(photos), ok: true },
    { icon: CalendarCheck, label: "On RevMate", value: `Since ${since}`, ok: true },
  ].filter(Boolean) as { icon: typeof Gauge; label: string; value: string; ok: boolean }[];

  return (
    <section className="mt-3 rounded-2xl border border-border p-3">
      <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        Car CV
      </h3>
      <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-2.5">
        {rows.map(({ icon: Icon, label, value, ok }) => (
          <div key={label} className="flex min-w-0 items-center gap-2">
            <span
              className={`flex size-8 shrink-0 items-center justify-center rounded-lg ${ok ? "bg-primary/10 text-primary" : "bg-red-500/10 text-red-600"}`}
            >
              <Icon className="size-4" aria-hidden />
            </span>
            <div className="min-w-0">
              <dt className="text-[11px] text-muted-foreground">{label}</dt>
              <dd className={`truncate text-sm font-semibold ${ok ? "" : "text-red-600"}`}>
                {value}
              </dd>
            </div>
          </div>
        ))}
      </dl>
    </section>
  );
}
