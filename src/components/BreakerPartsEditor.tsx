import { useState } from "react";
import { ClipboardPaste, Plus, X } from "lucide-react";
import { parsePartsList, type DraftPart } from "@/lib/breaking";

const INPUT =
  "h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring";

/**
 * The parts list while writing a breaking advert: paste a Facebook list and
 * it fills itself in, or add parts one by one. Every row can be changed.
 */
export function BreakerPartsEditor({
  parts,
  onChange,
  onTitle,
}: {
  parts: DraftPart[];
  onChange: (parts: DraftPart[]) => void;
  onTitle?: (title: string) => void;
}) {
  const [paste, setPaste] = useState("");
  const [read, setRead] = useState<number | null>(null);

  function readPaste() {
    const { title, parts: found } = parsePartsList(paste);
    if (!found.length) {
      setRead(0);
      return;
    }
    onChange([...parts, ...found].slice(0, 150));
    if (title) onTitle?.(title);
    setRead(found.length);
    setPaste("");
  }

  const set = (i: number, patch: Partial<DraftPart>) =>
    onChange(parts.map((p, j) => (j === i ? { ...p, ...patch } : p)));

  return (
    <div className="space-y-3">
      <div className="rounded-2xl border border-dashed border-primary/40 bg-primary/5 p-3">
        <label htmlFor="parts-paste" className="flex items-center gap-2 text-sm font-semibold">
          <ClipboardPaste className="size-4 text-primary" /> Paste your parts list
        </label>
        <p className="mt-0.5 text-xs text-muted-foreground">
          Copy it from Facebook or your notes. Each part and its £ price gets its own row.
        </p>
        <textarea
          id="parts-paste"
          value={paste}
          onChange={(e) => {
            setPaste(e.target.value);
            setRead(null);
          }}
          rows={4}
          placeholder={"Venom450 turbo\n£1150\n\nDerenza rad £200"}
          className="mt-2 w-full rounded-lg border border-input bg-background p-2.5 text-sm"
        />
        <button
          type="button"
          onClick={readPaste}
          disabled={!paste.trim()}
          className="mt-2 min-h-10 w-full rounded-full bg-primary text-sm font-bold text-primary-foreground disabled:opacity-50"
        >
          Add these parts
        </button>
        {read != null && (
          <p className="mt-1.5 text-center text-xs font-medium" role="status">
            {read
              ? `Added ${read} part${read === 1 ? "" : "s"}. Check the prices below.`
              : "Couldn't find any parts in that. Add them below instead."}
          </p>
        )}
      </div>

      {parts.length > 0 && (
        <ul className="space-y-2">
          {parts.map((p, i) => (
            <li key={i} className="panel-in rounded-xl border border-border bg-card p-2.5">
              <div className="flex gap-2">
                <input
                  aria-label="Part"
                  value={p.name}
                  maxLength={80}
                  onChange={(e) => set(i, { name: e.target.value })}
                  placeholder="Part"
                  className={`${INPUT} flex-1`}
                />
                <div className="relative w-24 shrink-0">
                  <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
                    £
                  </span>
                  <input
                    aria-label="Price"
                    inputMode="numeric"
                    value={p.price ?? ""}
                    onChange={(e) => {
                      const v = e.target.value.replace(/[^\d.]/g, "");
                      set(i, { price: v ? Math.min(Number(v), 1_000_000) : null });
                    }}
                    placeholder="Ask"
                    className={`${INPUT} pl-6`}
                  />
                </div>
                <button
                  type="button"
                  aria-label={`Remove ${p.name || "part"}`}
                  onClick={() => onChange(parts.filter((_, j) => j !== i))}
                  className="flex size-10 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted"
                >
                  <X className="size-4" />
                </button>
              </div>
              {p.details != null && (
                <input
                  aria-label="Details"
                  value={p.details}
                  maxLength={500}
                  onChange={(e) => set(i, { details: e.target.value || null })}
                  className={`${INPUT} mt-2 h-9 text-xs`}
                />
              )}
            </li>
          ))}
        </ul>
      )}

      <button
        type="button"
        onClick={() => onChange([...parts, { name: "", details: null, price: null }])}
        disabled={parts.length >= 150}
        className="flex min-h-10 w-full items-center justify-center gap-1.5 rounded-full border border-border text-sm font-semibold"
      >
        <Plus className="size-4" /> Add a part
      </button>
    </div>
  );
}
