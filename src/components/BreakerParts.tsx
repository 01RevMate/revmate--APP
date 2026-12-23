import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Check, ChevronDown, MessageCircle, Plus, Trash2, Wrench } from "lucide-react";
import { BreakerPartsEditor } from "@/components/BreakerPartsEditor";
import { formatPrice } from "@/lib/marketplace";
import {
  addBreakerParts,
  deleteBreakerPart,
  fetchBreakerParts,
  PART_STATUS_INFO,
  partsTotals,
  updateBreakerPart,
  type BreakerPart,
  type DraftPart,
  type PartStatus,
} from "@/lib/breaking";

/**
 * The parts on a breaking advert. Buyers see what's left and tap "Ask" to
 * start a message about that part (they send it themselves). The seller sees
 * a tracker: what's sold, what's left, and one tap to change each part.
 */
export function BreakerParts({
  listingId,
  isOwner,
  active,
  onAsk,
}: {
  listingId: string;
  isOwner: boolean;
  active: boolean;
  onAsk: (text: string) => void;
}) {
  const queryClient = useQueryClient();
  const key = ["breaker-parts", listingId];
  const { data: parts = [], isLoading } = useQuery({
    queryKey: key,
    queryFn: () => fetchBreakerParts(listingId),
  });
  const [showSold, setShowSold] = useState(false);
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState<DraftPart[]>([]);
  const t = partsTotals(parts);
  const refresh = () => queryClient.invalidateQueries({ queryKey: key });

  async function setStatus(part: BreakerPart, status: PartStatus) {
    queryClient.setQueryData<BreakerPart[]>(key, (old) =>
      (old ?? []).map((p) => (p.id === part.id ? { ...p, status } : p)),
    );
    try {
      await updateBreakerPart(part.id, { status });
    } catch {
      toast.error("Couldn't update that part");
    }
    void refresh();
  }

  async function setPrice(part: BreakerPart, raw: string) {
    const v = raw.replace(/[^\d.]/g, "");
    const price = v ? Math.min(Number(v), 1_000_000) : null;
    if (price === part.price) return;
    try {
      await updateBreakerPart(part.id, { price });
      void refresh();
    } catch {
      toast.error("Couldn't change the price");
    }
  }

  async function remove(part: BreakerPart) {
    if (!confirm(`Remove ${part.name}?`)) return;
    try {
      await deleteBreakerPart(part.id);
      void refresh();
    } catch {
      toast.error("Couldn't remove that part");
    }
  }

  async function saveNew() {
    const named = draft.filter((p) => p.name.trim());
    if (!named.length) {
      setAdding(false);
      return;
    }
    try {
      await addBreakerParts(listingId, named, parts.length);
      setDraft([]);
      setAdding(false);
      toast.success(`Added ${named.length} part${named.length === 1 ? "" : "s"}`);
      void refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't add those parts");
    }
  }

  const live = parts.filter((p) => p.status !== "sold");
  const sold = parts.filter((p) => p.status === "sold");

  return (
    <section className="mt-5 rounded-2xl border border-border bg-card p-3">
      <h2 className="flex items-center gap-2 text-lg font-bold">
        <Wrench className="size-5 text-primary" /> Parts
        <span className="text-sm font-medium text-muted-foreground">
          {t.left} left{t.sold ? ` · ${t.sold} sold` : ""}
        </span>
      </h2>

      {isOwner && t.total > 0 && (
        <div className="mt-3 rounded-xl bg-muted/60 p-3">
          <div className="flex items-baseline justify-between text-sm">
            <span className="font-semibold">Sold {formatPrice(t.soldValue)}</span>
            <span className="text-muted-foreground">{formatPrice(t.leftValue)} still to sell</span>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-background">
            <div
              className="h-full rounded-full bg-primary transition-[width] duration-700"
              style={{ width: `${t.total ? (t.sold / t.total) * 100 : 0}%` }}
            />
          </div>
          <p className="mt-1.5 text-xs text-muted-foreground">
            Tap a part's status as it goes. Only you see this box.
          </p>
        </div>
      )}

      {isLoading ? (
        <p className="mt-3 text-sm text-muted-foreground">Loading parts…</p>
      ) : !parts.length ? (
        <p className="mt-3 text-sm text-muted-foreground">No parts listed yet.</p>
      ) : (
        <ul className="mt-3 divide-y divide-border">
          {live.map((p) => (
            <PartRow
              key={p.id}
              part={p}
              isOwner={isOwner}
              active={active}
              onAsk={onAsk}
              onStatus={setStatus}
              onPrice={setPrice}
              onRemove={remove}
            />
          ))}
        </ul>
      )}

      {sold.length > 0 && (
        <>
          <button
            type="button"
            onClick={() => setShowSold((v) => !v)}
            className="mt-2 flex min-h-10 w-full items-center justify-center gap-1 text-sm font-semibold text-muted-foreground"
          >
            {showSold ? "Hide" : "Show"} {sold.length} sold
            <ChevronDown
              className={`size-4 transition-transform ${showSold ? "rotate-180" : ""}`}
            />
          </button>
          {showSold && (
            <ul className="divide-y divide-border opacity-70">
              {sold.map((p) => (
                <PartRow
                  key={p.id}
                  part={p}
                  isOwner={isOwner}
                  active={false}
                  onAsk={onAsk}
                  onStatus={setStatus}
                  onPrice={setPrice}
                  onRemove={remove}
                />
              ))}
            </ul>
          )}
        </>
      )}

      {isOwner && active && (
        <div className="mt-3">
          {adding ? (
            <>
              <BreakerPartsEditor parts={draft} onChange={setDraft} />
              <div className="mt-2 flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setAdding(false);
                    setDraft([]);
                  }}
                  className="min-h-10 flex-1 rounded-full border border-border text-sm font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={saveNew}
                  className="min-h-10 flex-1 rounded-full bg-primary text-sm font-bold text-primary-foreground"
                >
                  Save parts
                </button>
              </div>
            </>
          ) : (
            <button
              type="button"
              onClick={() => setAdding(true)}
              className="flex min-h-10 w-full items-center justify-center gap-1.5 rounded-full border border-border text-sm font-semibold"
            >
              <Plus className="size-4" /> Add more parts
            </button>
          )}
        </div>
      )}
    </section>
  );
}

function PartRow({
  part,
  isOwner,
  active,
  onAsk,
  onStatus,
  onPrice,
  onRemove,
}: {
  part: BreakerPart;
  isOwner: boolean;
  active: boolean;
  onAsk: (text: string) => void;
  onStatus: (p: BreakerPart, s: PartStatus) => void;
  onPrice: (p: BreakerPart, raw: string) => void;
  onRemove: (p: BreakerPart) => void;
}) {
  const info = PART_STATUS_INFO[part.status];
  return (
    <li className="py-2.5">
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <p className={`font-semibold ${part.status === "sold" ? "line-through" : ""}`}>
            {part.name}
          </p>
          {part.details && <p className="text-xs text-muted-foreground">{part.details}</p>}
        </div>
        {isOwner ? (
          <div className="relative w-24 shrink-0">
            <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
              £
            </span>
            <input
              aria-label={`Price of ${part.name}`}
              inputMode="numeric"
              defaultValue={part.price ?? ""}
              placeholder="Ask"
              onBlur={(e) => onPrice(part, e.target.value)}
              className="h-9 w-full rounded-lg border border-input bg-background pl-6 pr-2 text-sm font-bold"
            />
          </div>
        ) : (
          <span className="shrink-0 text-base font-extrabold">
            {part.price != null ? formatPrice(part.price) : "Ask"}
          </span>
        )}
      </div>
      <div className="mt-1.5 flex items-center gap-1.5">
        {isOwner ? (
          <>
            {(Object.keys(PART_STATUS_INFO) as PartStatus[]).map((s) => (
              <button
                key={s}
                type="button"
                aria-pressed={part.status === s}
                onClick={() => onStatus(part, s)}
                className={`flex min-h-8 items-center gap-1 rounded-full px-2.5 text-xs font-bold transition-colors ${part.status === s ? PART_STATUS_INFO[s].tone + " ring-1 ring-current" : "text-muted-foreground"}`}
              >
                {part.status === s && <Check className="size-3" />}
                {PART_STATUS_INFO[s].label}
              </button>
            ))}
            <button
              type="button"
              aria-label={`Remove ${part.name}`}
              onClick={() => onRemove(part)}
              className="ml-auto flex size-8 items-center justify-center rounded-full text-muted-foreground hover:bg-muted"
            >
              <Trash2 className="size-3.5" />
            </button>
          </>
        ) : (
          <>
            <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${info.tone}`}>
              {info.label}
            </span>
            {active && part.status === "available" && (
              <button
                type="button"
                onClick={() =>
                  onAsk(
                    `Hi, is the ${part.name}${part.price != null ? ` (${formatPrice(part.price)})` : ""} still available?`,
                  )
                }
                className="ml-auto flex min-h-8 items-center gap-1 rounded-full bg-primary/10 px-3 text-xs font-bold text-primary"
              >
                <MessageCircle className="size-3.5" /> Ask
              </button>
            )}
          </>
        )}
      </div>
    </li>
  );
}
