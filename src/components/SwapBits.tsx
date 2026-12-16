import { ArrowLeftRight, Info } from "lucide-react";
import { MAX_SWAP_WANTED, type SwapDetails } from "@/lib/swaps";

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

export function SwapPanel({ wanted }: { offered?: string; wanted: string | null }) {
  const wants = wanted && !/^open to ideas/i.test(wanted.trim()) ? wanted.trim() : null;
  return (
    <section className="rounded-2xl bg-muted/60 p-4">
      <h2 className="flex items-center gap-2 text-base font-bold"><ArrowLeftRight className="size-4" /> Want to swap?</h2>
      <p className="mt-1.5 whitespace-pre-wrap text-sm">
        {wants ? <>They're after: <span className="font-semibold">{wants}</span></> : "They're open to any swap."}
      </p>
      <p className="mt-1 text-sm text-muted-foreground">Tap Swap with my car to offer yours. They can accept, say no, or chat first.</p>
      <p className="mt-3 flex gap-2 text-xs text-muted-foreground"><Info className="mt-0.5 size-3.5 shrink-0" /> RevMate isn't part of the swap. See the car in person and agree everything before you swap.</p>
    </section>
  );
}
