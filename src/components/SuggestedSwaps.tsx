import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeftRight, Check, Pencil, Plus, Sparkles, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  MAX_WANTS,
  addTyped,
  carLabel,
  fromConfirmed,
  prefChips,
  readSwapWants,
  removeChip,
  toConfirmed,
  type SwapPrefs,
} from "@/lib/swapWants";
import {
  FROM_SUGGESTED,
  fetchMyPrefs,
  fetchSuggestions,
  milesText,
  noteSuggestion,
  reasonLines,
  saveMyPrefs,
} from "@/lib/suggestedSwaps";
import { readSwapWordingWithAi } from "@/lib/swapWantsAi.functions";
import { ConsentGate } from "@/components/FeatureConsent";
import { useAuth } from "@/hooks/useAuth";
import { mayCall } from "@/lib/featureConsent";

// The owner's own live swap advert: check what we read from "What would you
// swap for?", then see up to three possible swaps where each car is one the
// other owner said they'd take. Nothing is sent to anyone from here.

type Props = { listingId: string; swapWanted: string | null };

export function SuggestedSwaps({ listingId, swapWanted }: Props) {
  const prefs = useQuery({
    queryKey: ["swap-prefs", listingId],
    queryFn: () => fetchMyPrefs(listingId),
    retry: false,
    staleTime: 60_000,
  });
  const [editing, setEditing] = useState(false);

  // SQL not live yet, or any read error: show nothing rather than a broken box.
  if (prefs.isLoading || prefs.isError) return null;
  const saved = prefs.data;
  const needsCheck = !saved || saved.wording_changed || saved.wants.length === 0;

  return (
    <section
      className="mt-6 rounded-2xl border border-border bg-card p-4"
      aria-labelledby="suggested-swaps"
    >
      <h2 id="suggested-swaps" className="flex items-center gap-2 text-base font-bold">
        <ArrowLeftRight className="size-4" /> Suggested swaps
      </h2>
      {editing || needsCheck ? (
        <PrefsEditor
          listingId={listingId}
          swapWanted={swapWanted}
          start={saved && !saved.wording_changed ? fromConfirmed(saved) : readSwapWants(swapWanted)}
          changed={Boolean(saved?.wording_changed)}
          onDone={() => setEditing(false)}
          onCancel={saved && !needsCheck ? () => setEditing(false) : undefined}
        />
      ) : (
        <SuggestionList
          listingId={listingId}
          lookingFor={saved ? prefChips(fromConfirmed(saved)).map((c) => c.label) : []}
          onEdit={() => setEditing(true)}
        />
      )}
    </section>
  );
}

function SuggestionList({
  listingId,
  lookingFor,
  onEdit,
}: {
  listingId: string;
  lookingFor: string[];
  onEdit: () => void;
}) {
  const list = useQuery({
    queryKey: ["swap-suggestions", listingId],
    queryFn: () => fetchSuggestions(listingId),
    retry: false,
  });
  const counted = useRef(false);
  useEffect(() => {
    if (!counted.current && list.data?.length) {
      counted.current = true;
      noteSuggestion("shown");
    }
  }, [list.data]);

  if (list.isLoading)
    return <p className="mt-3 text-sm text-muted-foreground">Looking for possible swaps…</p>;
  if (list.isError)
    return (
      <p className="mt-3 text-sm text-muted-foreground">Couldn't load suggestions right now.</p>
    );
  const rows = list.data ?? [];

  return (
    <div className="mt-2 space-y-3">
      <div className="flex items-start justify-between gap-2 text-sm">
        <p className="min-w-0 text-muted-foreground">
          Looking for: <span className="font-medium text-foreground">{lookingFor.join(" · ")}</span>
        </p>
        <button
          type="button"
          onClick={onEdit}
          className="flex shrink-0 items-center gap-1 font-semibold text-primary"
        >
          <Pencil className="size-3.5" /> Change
        </button>
      </div>
      {rows.length === 0 ? (
        <div className="rounded-xl bg-muted/60 p-3">
          <p className="font-semibold">No good matches yet</p>
          <p className="mt-1 text-sm text-muted-foreground">
            We'll show a swap here when another owner has what you want and would take your car.
          </p>
        </div>
      ) : (
        <>
          {rows.map((s) => {
            const [mine, theirs] = reasonLines(s);
            const miles = milesText(s.miles_band);
            return (
              <article
                key={s.listing_id}
                className="rounded-xl border border-border p-3"
                data-testid="suggested-swap"
              >
                <div className="flex gap-3">
                  {s.photo && /^https?:\/\//.test(s.photo) ? (
                    <img
                      src={s.photo}
                      alt=""
                      className="size-16 shrink-0 rounded-lg object-cover"
                      loading="lazy"
                    />
                  ) : null}
                  <div className="min-w-0">
                    <span className="inline-block rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-semibold text-primary">
                      Possible swap
                    </span>
                    <p className="mt-1 break-words font-semibold leading-snug">{s.title}</p>
                    <p className="text-xs text-muted-foreground">
                      {[
                        s.year,
                        s.mileage != null ? `${s.mileage.toLocaleString("en-GB")} miles` : null,
                        s.price != null ? `Guide £${s.price.toLocaleString("en-GB")}` : null,
                        miles,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  </div>
                </div>
                <ul className="mt-2 space-y-1 text-sm">
                  <li>{mine}</li>
                  <li>{theirs}</li>
                  {s.cash_note && <li className="text-muted-foreground">{s.cash_note}</li>}
                </ul>
                <Button asChild size="sm" variant="secondary" className="mt-3 w-full">
                  <Link
                    to="/marketplace/$listingId"
                    params={{ listingId: s.listing_id }}
                    search={{ from: FROM_SUGGESTED } as never}
                    onClick={() => noteSuggestion("view")}
                  >
                    View advert
                  </Link>
                </Button>
              </article>
            );
          })}
        </>
      )}
      <p className="text-xs text-muted-foreground">Only you see this. Nobody is messaged.</p>
    </div>
  );
}

/** One line of chips read from the advert, a type-to-add box, and Find matches. */
function PrefsEditor({
  listingId,
  swapWanted,
  start,
  changed,
  onDone,
  onCancel,
}: {
  listingId: string;
  swapWanted: string | null;
  start: SwapPrefs;
  changed: boolean;
  onDone: () => void;
  onCancel?: (() => void) | undefined;
}) {
  const qc = useQueryClient();
  const { user } = useAuth();
  const [p, setP] = useState<SwapPrefs>(start);
  const [typed, setTyped] = useState("");
  const chips = prefChips(p);
  const skipped = [...p.passing, ...p.unread];

  const save = useMutation({
    mutationFn: () => saveMyPrefs(listingId, toConfirmed(p)),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["swap-prefs", listingId] });
      await qc.invalidateQueries({ queryKey: ["swap-suggestions", listingId] });
      onDone();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const ai = useMutation({
    mutationFn: async () => {
      // Rechecked right before sending (another tab or account may have changed it).
      if (!mayCall("ai-swap-wording", user?.id)) throw new Error("Ask AI needs your OK first.");
      return readSwapWordingWithAi({ data: { listingId } });
    },
    onSuccess: (res) => {
      if (res.error) return void toast.error(res.error);
      const wants = res.wants.filter((w) => !p.wants.some((x) => carLabel(x) === carLabel(w)));
      const avoid = res.avoid.filter((a) => !p.avoid.some((x) => carLabel(x) === carLabel(a)));
      if (!wants.length && !avoid.length)
        return void toast("Nothing more to add from your wording.");
      setP({
        ...p,
        wants: [...p.wants, ...wants].slice(0, MAX_WANTS),
        avoid: [...p.avoid, ...avoid].slice(0, MAX_WANTS),
      });
    },
    onError: (e: Error) =>
      toast.error(
        e.message === "Ask AI needs your OK first."
          ? e.message
          : "Couldn't read it right now. Type a car instead.",
      ),
  });

  const add = () => {
    if (!typed.trim()) return;
    const { prefs, added } = addTyped(p, typed);
    if (!added)
      return void toast("Couldn't spot a car there. Try a make and model, e.g. Golf GTI.");
    setP(prefs);
    setTyped("");
  };

  return (
    <div className="mt-2 space-y-3 text-sm">
      <p className="text-muted-foreground">
        {changed
          ? "Your swap wording changed. Check this and we'll look again."
          : chips.length
            ? "From your advert, we'll look for:"
            : "We couldn't spot a car in your swap wording. Type one below."}
      </p>
      {chips.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {chips.map((c) => (
            <span
              key={c.key}
              className={`inline-flex max-w-full items-center gap-1 rounded-full py-1 pl-3 pr-1.5 font-medium ${c.kind === "want" ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200" : c.kind === "avoid" ? "bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300" : "bg-muted"}`}
            >
              <span className="break-words">{c.label}</span>
              <button
                type="button"
                onClick={() => setP(removeChip(p, c.key))}
                aria-label={`Remove ${c.label}`}
                className="rounded-full p-0.5 hover:bg-background/60"
              >
                <X className="size-3.5" />
              </button>
            </span>
          ))}
        </div>
      )}
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          add();
        }}
      >
        <input
          value={typed}
          onChange={(e) => setTyped(e.target.value.slice(0, 120))}
          placeholder="Add, e.g. Focus ST or no BMW"
          aria-label="Add a car or a deal-breaker"
          className="min-w-0 flex-1 rounded-full border border-input bg-background px-3 py-2"
        />
        <Button
          type="submit"
          variant="secondary"
          size="icon"
          className="shrink-0 rounded-full"
          aria-label="Add"
          disabled={!typed.trim()}
        >
          <Plus className="size-4" />
        </Button>
      </form>
      {!p.wants.length && swapWanted?.trim() && (
        <ConsentGate feature="ai-swap-wording" onConfirmed={() => ai.mutate()}>
          {(open) => (
            <button
              type="button"
              className="flex min-h-11 items-center gap-1.5 text-xs font-semibold text-primary"
              disabled={ai.isPending}
              onClick={open}
            >
              <Sparkles className="size-3.5" />{" "}
              {ai.isPending ? "Reading…" : "Ask AI to read my wording"}
            </button>
          )}
        </ConsentGate>
      )}
      {skipped.length > 0 && (
        <p className="text-xs text-muted-foreground">
          Skipped: {skipped.map((t) => `“${t}”`).join(", ")}
        </p>
      )}
      <div className="flex gap-2">
        {onCancel && (
          <Button type="button" variant="outline" className="flex-1" onClick={onCancel}>
            Cancel
          </Button>
        )}
        <Button
          type="button"
          className="flex-1 gap-1.5"
          disabled={!p.wants.length || save.isPending}
          onClick={() => save.mutate()}
        >
          <Check className="size-4" /> {save.isPending ? "Saving…" : "Find matches"}
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">Only you see this. Nobody is messaged.</p>
    </div>
  );
}
