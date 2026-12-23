import { ArrowRight } from "lucide-react";
import { CarLogo } from "@/components/CarLogo";
import type { ParsedSwitch } from "@/lib/carSwitch";

/** Old car's badge on the left, arrow, new car's badge on the right. */
export function SwitchBanner({ data }: { data: ParsedSwitch }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl bg-muted/60 p-3">
      <Side make={data.fromMake} name={data.from} faded />
      <ArrowRight className="size-6 shrink-0 text-primary" aria-label="switched to" />
      <Side make={data.toMake} name={data.to} />
    </div>
  );
}

function Side({ make, name, faded }: { make: string | null; name: string; faded?: boolean }) {
  return (
    <div className="flex min-w-0 flex-1 flex-col items-center gap-1.5 text-center">
      {make ? (
        <CarLogo make={make} className={`size-14 ${faded ? "opacity-60 grayscale" : ""}`} />
      ) : (
        <span className="size-14 rounded-full bg-background" />
      )}
      <span
        className={`line-clamp-2 text-xs font-semibold ${faded ? "text-muted-foreground" : ""}`}
      >
        {name}
      </span>
    </div>
  );
}
