import { ArrowLeftRight, Info } from "lucide-react";
import { compareSwap, MAX_SWAP_WANTED, type SwapDetails } from "@/lib/swaps";

export function SwapFields({ value, onChange, hideToggle = false }: { value: SwapDetails; onChange: (value: SwapDetails) => void; hideToggle?: boolean }) {
  return (
    <div className={hideToggle ? "space-y-2" : "space-y-2 rounded-xl bg-muted/60 p-3"}>
      {!hideToggle && <label className="flex items-center gap-2 text-sm font-medium">
        <input type="checkbox" checked={value.open_to_swaps} onChange={(e) => onChange({ ...value, open_to_swaps: e.target.checked })} />
        Open to swaps
      </label>}
      {value.open_to_swaps && (
        <label className="block space-y-1.5">
          <span className="text-sm font-medium">What would you swap for?</span>
          <textarea
            value={value.swap_wanted}
            onChange={(e) => onChange({ ...value, swap_wanted: e.target.value })}
            maxLength={MAX_SWAP_WANTED}
            rows={3}
            placeholder="E.g. a drift-ready E46, a manual Golf, or open to ideas"
            className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
          />
          {!hideToggle && <span className="block text-xs text-muted-foreground">Swaps are arranged between members. RevMate isn’t involved and doesn’t check or guarantee them.</span>}
        </label>
      )}
    </div>
  );
}

export function SwapPanel({ offered, wanted }: { offered: string; wanted: string | null }) {
  const comparison = compareSwap(offered, wanted);
  return (
    <section className="rounded-xl border border-border bg-card p-4">
      <h2 className="flex items-center gap-2 text-base font-bold"><ArrowLeftRight className="size-4" /> Open to swaps</h2>
      <p className="mt-2 whitespace-pre-wrap text-sm"><span className="font-semibold">Wants:</span> {wanted}</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <PartList title="Offered" parts={comparison.offeredOnly} />
        <PartList title="In both" parts={comparison.shared} />
        <PartList title="Wanted" parts={comparison.wantedOnly} />
      </div>
      {!comparison.offered.length && !comparison.wanted.length && <p className="mt-3 text-sm text-muted-foreground">No parts listed clearly yet. Read the full description and ask the seller.</p>}
      <p className="mt-3 flex gap-2 text-xs text-muted-foreground"><Info className="mt-0.5 size-3.5 shrink-0" /> RevMate isn’t involved in swaps. Inspect everything and agree the details with the other member.</p>
    </section>
  );
}

function PartList({ title, parts }: { title: string; parts: string[] }) {
  return (
    <div className="rounded-lg bg-muted/60 p-3">
      <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{title}</h3>
      {parts.length ? <ul className="mt-2 flex flex-wrap gap-1.5">{parts.map((part) => <li key={part} className="rounded-full bg-background px-2.5 py-1 text-xs font-medium">{part}</li>)}</ul> : <p className="mt-2 text-xs text-muted-foreground">None found</p>}
    </div>
  );
}