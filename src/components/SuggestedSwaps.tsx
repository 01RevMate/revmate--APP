import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeftRight, Check, Pencil, Plus, Sparkles, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { APPROVED_VEHICLE_MAKES } from "@/lib/approvedVehicleMakes";
import { getModelsForMake } from "@/lib/vehicleModels";
import {
  CASH_WORDS,
  FUEL_WORDS,
  MAX_WANTS,
  carLabel,
  fromConfirmed,
  readSwapWants,
  toConfirmed,
  type CashTerms,
  type Fuel,
  type Gearbox,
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
        <SuggestionList listingId={listingId} onEdit={() => setEditing(true)} />
      )}
    </section>
  );
}

function SuggestionList({ listingId, onEdit }: { listingId: string; onEdit: () => void }) {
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
      {rows.length === 0 ? (
        <div className="rounded-xl bg-muted/60 p-3">
          <p className="font-semibold">No good matches yet</p>
          <p className="mt-1 text-sm text-muted-foreground">
            We only suggest a swap when each car is one the other owner said they'd take. New
            adverts are checked each time you open this.
          </p>
        </div>
      ) : (
        <>
          <p className="text-sm text-muted-foreground">
            Possible swaps where each car fits what the other owner said they'd take.
          </p>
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
      <Button variant="outline" size="sm" className="w-full gap-2" onClick={onEdit}>
        <Pencil className="size-4" /> Edit what you'd take
      </Button>
      <p className="text-xs text-muted-foreground">
        Nobody is told about this list. If you like one, open the advert and offer a swap as normal.
      </p>
    </div>
  );
}

const FUELS: Fuel[] = ["petrol", "diesel", "hybrid", "electric"];
const MAKES = [...APPROVED_VEHICLE_MAKES].sort((a, b) => a.localeCompare(b));
const field = "w-full rounded-md border border-input bg-background px-2 py-2 text-sm";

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
  const [p, setP] = useState<SwapPrefs>(start);
  const [make, setMake] = useState("");
  const [model, setModel] = useState("");
  const [trim, setTrim] = useState("");
  const [avoidMake, setAvoidMake] = useState("");
  const models = useMemo(() => (make ? getModelsForMake(make) : []), [make]);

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
    mutationFn: () => readSwapWordingWithAi({ data: { listingId } }),
    onSuccess: (res) => {
      if (res.error) return void toast.error(res.error);
      const found = res.wants.filter((w) => !p.wants.some((x) => carLabel(x) === carLabel(w)));
      const avoid = res.avoid.filter((a) => !p.avoid.some((x) => carLabel(x) === carLabel(a)));
      if (!found.length && !avoid.length)
        return void toast("Nothing more to add from your wording.");
      setP({
        ...p,
        wants: [...p.wants, ...found].slice(0, MAX_WANTS),
        avoid: [...p.avoid, ...avoid].slice(0, MAX_WANTS),
      });
      toast("Added what AI picked up. Check it before you confirm.");
    },
    onError: () => toast.error("Couldn't read it right now. You can add cars yourself."),
  });

  const addWant = () => {
    if (!make || p.wants.length >= MAX_WANTS) return;
    const item = {
      make,
      model: model.trim() || null,
      trim: trim.trim() || null,
      source: "Added by you",
    };
    if (!p.wants.some((w) => carLabel(w) === carLabel(item)))
      setP({ ...p, wants: [...p.wants, item] });
    setModel("");
    setTrim("");
  };
  const toggleAvoidFuel = (fuel: Fuel) =>
    setP({
      ...p,
      avoidFuels: p.avoidFuels.some((f) => f.value === fuel)
        ? p.avoidFuels.filter((f) => f.value !== fuel)
        : [...p.avoidFuels, { value: fuel, source: "Added by you" }],
      needFuels: p.needFuels.filter((f) => f.value !== fuel),
    });
  const toggleNeedFuel = (fuel: Fuel) =>
    setP({
      ...p,
      needFuels: p.needFuels.some((f) => f.value === fuel)
        ? p.needFuels.filter((f) => f.value !== fuel)
        : [...p.needFuels, { value: fuel, source: "Added by you" }],
      avoidFuels: p.avoidFuels.filter((f) => f.value !== fuel),
    });

  const showAi = !p.wants.length && (p.unread.length > 0 || p.vague) && Boolean(swapWanted?.trim());

  return (
    <div className="mt-2 space-y-4 text-sm">
      <p className="text-muted-foreground">
        {changed
          ? "Your swap wording changed. Check this again to keep getting suggestions."
          : "Check what we picked up from your advert. Only what you confirm is used, and it isn't shown to anyone."}
      </p>
      {swapWanted && (
        <p className="rounded-lg bg-muted/60 p-2 text-xs">
          <span className="font-semibold">You wrote:</span> “{swapWanted}”
        </p>
      )}

      <Group title="Cars you'd take">
        {p.wants.length === 0 && (
          <p className="text-muted-foreground">None yet. Add at least one to get suggestions.</p>
        )}
        <div className="flex flex-wrap gap-2">
          {p.wants.map((w, i) => (
            <Chip
              key={`${carLabel(w)}-${i}`}
              label={carLabel(w)}
              source={w.source}
              onRemove={() => setP({ ...p, wants: p.wants.filter((_, j) => j !== i) })}
            />
          ))}
        </div>
        <div className="grid grid-cols-2 gap-2">
          <select
            aria-label="Make"
            value={make}
            onChange={(e) => {
              setMake(e.target.value);
              setModel("");
            }}
            className={field}
          >
            <option value="">Make…</option>
            {MAKES.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
          <input
            aria-label="Model (optional)"
            list="swap-models"
            value={model}
            onChange={(e) => setModel(e.target.value.slice(0, 60))}
            placeholder="Any model"
            className={field}
            disabled={!make}
          />
          <datalist id="swap-models">
            {models.map((m) => (
              <option key={m} value={m} />
            ))}
          </datalist>
          <input
            aria-label="Trim (optional)"
            value={trim}
            onChange={(e) => setTrim(e.target.value.slice(0, 40))}
            placeholder="Trim, e.g. GTI"
            className={field}
            disabled={!model.trim()}
          />
          <Button
            type="button"
            variant="secondary"
            onClick={addWant}
            disabled={!make || p.wants.length >= MAX_WANTS}
            className="gap-1"
          >
            <Plus className="size-4" /> Add car
          </Button>
        </div>
        {showAi && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="gap-1.5"
            disabled={ai.isPending}
            onClick={() => ai.mutate()}
          >
            <Sparkles className="size-4" />{" "}
            {ai.isPending ? "Reading…" : "Ask AI to read my wording"}
          </Button>
        )}
      </Group>

      <Group title="Deal-breakers">
        <div className="flex flex-wrap gap-2">
          {p.avoid.map((a, i) => (
            <Chip
              key={`${carLabel(a)}-${i}`}
              label={`No ${carLabel(a)}`}
              source={a.source}
              onRemove={() => setP({ ...p, avoid: p.avoid.filter((_, j) => j !== i) })}
            />
          ))}
        </div>
        <div className="grid grid-cols-2 gap-2">
          <select
            aria-label="Make to rule out"
            value={avoidMake}
            onChange={(e) => setAvoidMake(e.target.value)}
            className={field}
          >
            <option value="">Make…</option>
            {MAKES.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
          <Button
            type="button"
            variant="secondary"
            disabled={!avoidMake}
            onClick={() => {
              if (!p.avoid.some((a) => a.make === avoidMake && !a.model))
                setP({
                  ...p,
                  avoid: [...p.avoid, { make: avoidMake, model: null, source: "Added by you" }],
                });
              setAvoidMake("");
            }}
          >
            Rule out
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">Fuel</p>
        <div className="grid grid-cols-2 gap-2">
          {FUELS.map((f) => {
            const state = p.needFuels.some((x) => x.value === f)
              ? "need"
              : p.avoidFuels.some((x) => x.value === f)
                ? "avoid"
                : "any";
            return (
              <button
                key={f}
                type="button"
                onClick={() =>
                  state === "any"
                    ? toggleAvoidFuel(f)
                    : state === "avoid"
                      ? toggleNeedFuel(f)
                      : setP({ ...p, needFuels: p.needFuels.filter((x) => x.value !== f) })
                }
                className={`min-h-10 rounded-lg border px-2 py-1.5 text-left ${state === "avoid" ? "border-red-300 bg-red-50 text-red-800 dark:bg-red-950/40 dark:text-red-200" : state === "need" ? "border-primary bg-primary/10" : "border-border"}`}
              >
                <span className="font-medium">{FUEL_WORDS[f]}</span>
                <span className="block text-xs text-muted-foreground">
                  {state === "avoid" ? "Not wanted" : state === "need" ? "Must be" : "Fine"}
                </span>
              </button>
            );
          })}
        </div>
      </Group>

      <Group title="Must have">
        <div className="grid grid-cols-2 gap-2">
          <label className="space-y-1">
            <span className="text-xs text-muted-foreground">Gearbox must be</span>
            <select
              value={p.needGearbox?.value ?? ""}
              onChange={(e) =>
                setP({
                  ...p,
                  needGearbox: e.target.value
                    ? { value: e.target.value as Gearbox, source: "Added by you" }
                    : null,
                  preferGearbox: e.target.value ? null : p.preferGearbox,
                })
              }
              className={field}
            >
              <option value="">Any</option>
              <option value="manual">Manual</option>
              <option value="automatic">Automatic</option>
            </select>
          </label>
          <label className="space-y-1">
            <span className="text-xs text-muted-foreground">Gearbox preferred</span>
            <select
              value={p.preferGearbox?.value ?? ""}
              disabled={Boolean(p.needGearbox)}
              onChange={(e) =>
                setP({
                  ...p,
                  preferGearbox: e.target.value
                    ? { value: e.target.value as Gearbox, source: "Added by you" }
                    : null,
                })
              }
              className={field}
            >
              <option value="">Either</option>
              <option value="manual">Manual</option>
              <option value="automatic">Automatic</option>
            </select>
          </label>
          <label className="space-y-1">
            <span className="text-xs text-muted-foreground">Max miles</span>
            <input
              inputMode="numeric"
              value={p.maxMileage?.value ?? ""}
              placeholder="Any"
              onChange={(e) => {
                const n = Number(e.target.value.replace(/\D/g, "").slice(0, 6));
                setP({ ...p, maxMileage: n ? { value: n, source: "Added by you" } : null });
              }}
              className={field}
            />
          </label>
          <label className="space-y-1">
            <span className="text-xs text-muted-foreground">Year from</span>
            <input
              inputMode="numeric"
              value={p.minYear?.value ?? ""}
              placeholder="Any"
              onChange={(e) => {
                const n = Number(e.target.value.replace(/\D/g, "").slice(0, 4));
                setP({ ...p, minYear: n ? { value: n, source: "Added by you" } : null });
              }}
              className={field}
            />
          </label>
        </div>
      </Group>

      <Group title="Cash">
        <select
          aria-label="Cash"
          value={p.cash?.value ?? ""}
          onChange={(e) =>
            setP({
              ...p,
              cash: e.target.value
                ? { value: e.target.value as CashTerms, source: "Added by you" }
                : null,
            })
          }
          className={field}
        >
          <option value="">Not said</option>
          {(Object.keys(CASH_WORDS) as CashTerms[]).map((c) => (
            <option key={c} value={c}>
              {CASH_WORDS[c]}
            </option>
          ))}
        </select>
        {p.cash && p.cash.source !== "Added by you" && p.cash.source !== "Saved" && (
          <p className="text-xs text-muted-foreground">From “{p.cash.source}”</p>
        )}
      </Group>

      {(p.passing.length > 0 || p.unread.length > 0) && (
        <div className="rounded-lg bg-muted/60 p-2 text-xs text-muted-foreground">
          {p.passing.map((t) => (
            <p key={`p-${t}`}>Not used: “{t}” (sounds like a car you had, not one you want).</p>
          ))}
          {p.unread.map((t) => (
            <p key={`u-${t}`}>Couldn't read: “{t}”. Add it above if it matters.</p>
          ))}
        </div>
      )}

      <div className="grid grid-cols-2 gap-2">
        {onCancel ? (
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancel
          </Button>
        ) : (
          <span />
        )}
        <Button
          type="button"
          className="gap-1.5"
          disabled={!p.wants.length || save.isPending}
          onClick={() => save.mutate()}
        >
          <Check className="size-4" /> {save.isPending ? "Saving…" : "Confirm"}
        </Button>
      </div>
    </div>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="space-y-2 rounded-xl border border-border p-3">
      <h3 className="font-semibold">{title}</h3>
      {children}
    </div>
  );
}

function Chip({
  label,
  source,
  onRemove,
}: {
  label: string;
  source: string;
  onRemove: () => void;
}) {
  const from = source !== "Added by you" && source !== "Saved" ? `From “${source}”` : null;
  return (
    <span className="inline-flex max-w-full items-start gap-1 rounded-lg bg-muted px-2 py-1">
      <span className="min-w-0">
        <span className="block break-words font-medium">{label}</span>
        {from && (
          <span className="block break-words text-[11px] text-muted-foreground">{from}</span>
        )}
      </span>
      <button
        type="button"
        onClick={onRemove}
        aria-label={`Remove ${label}`}
        className="shrink-0 rounded p-0.5 hover:bg-background"
      >
        <X className="size-3.5" />
      </button>
    </span>
  );
}
