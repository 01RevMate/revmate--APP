import { useState } from "react";
import { Check, ChevronDown, ShieldCheck, Trash2 } from "lucide-react";
import {
  DAMAGE_KINDS,
  DAMAGE_VIEWS,
  DAMAGE_VIEW_LABELS,
  MAX_DAMAGE_MARKS,
  newDamageMark,
  readDamageMarks,
  type DamageMark,
  type DamageView,
} from "@/lib/carDamage";

/** Generic inspection outlines, not a model-specific or verified inspection. */
function CarOutline({ view }: { view: DamageView }) {
  return (
    <svg
      viewBox="0 0 400 240"
      className="h-full w-full text-muted-foreground"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      aria-hidden="true"
    >
      {view === "top" ? (
        <>
          <path
            d="M118 30 Q200 12 282 30 L292 58 L292 190 Q286 218 270 220 L130 220 Q114 218 108 190 L108 58 Z"
            className="fill-background"
          />
          <path
            d="M120 70 Q200 45 280 70 L270 108 L130 108 Z M130 165 L270 165 L280 192 Q200 209 120 192 Z M130 112 L270 112 L270 161 L130 161 Z"
            className="fill-muted"
          />
          <path d="M115 42 Q200 30 285 42 M110 82 L92 85 L92 95 L108 95 M290 82 L308 85 L308 95 L292 95 M117 112 L117 161 M283 112 L283 161" />
          <path
            d="M108 50 L102 50 L102 75 L108 75 M292 50 L298 50 L298 75 L292 75 M108 177 L102 177 L102 200 L108 200 M292 177 L298 177 L298 200 L292 200"
            strokeWidth="5"
          />
        </>
      ) : view === "left" || view === "right" ? (
        <g transform={view === "right" ? "translate(400 0) scale(-1 1)" : undefined}>
          <path
            d="M32 157 L42 126 L90 117 L133 77 Q140 70 157 70 L242 70 Q257 73 291 116 L350 127 Q365 134 369 160 L366 183 L328 183 Q324 145 301 145 Q275 145 274 183 L122 183 Q120 145 96 145 Q70 145 69 183 L33 179 Z"
            className="fill-background"
          />
          <path
            d="M104 117 L141 82 L183 82 L183 117 Z M194 82 L239 82 L274 117 L194 117 Z"
            className="fill-muted"
          />
          <circle cx="96" cy="178" r="25" className="fill-muted" />
          <circle cx="301" cy="178" r="25" className="fill-muted" />
          <circle cx="96" cy="178" r="13" />
          <circle cx="301" cy="178" r="13" />
          <path d="M183 123 L183 176 M267 123 L267 168 M154 131 L169 131 M244 131 L255 131 M43 142 L69 142 M342 145 L364 145" />
        </g>
      ) : (
        <>
          <path
            d="M88 185 L82 130 L106 98 L130 52 Q200 40 270 52 L294 98 L318 130 L312 185 Z"
            className="fill-background"
          />
          <path d="M121 94 L139 62 Q200 53 261 62 L279 94 Z" className="fill-muted" />
          <path d="M82 114 L65 114 L65 124 L85 126 M318 114 L335 114 L335 124 L315 126 M90 166 L310 166" />
          <path
            d="M96 120 L141 120 L141 137 L96 137 Z M259 120 L304 120 L304 137 L259 137 Z"
            className="fill-muted"
          />
          <rect x="172" y="144" width="56" height="18" rx="3" />
          {view === "front" ? (
            <path d="M153 119 L247 119 L241 135 L159 135 Z M134 174 L266 174" />
          ) : (
            <path d="M96 102 Q200 112 304 102 M112 152 L288 152" />
          )}
          <path
            d="M90 185 L90 201 L113 201 L113 185 M287 185 L287 201 L310 201 L310 185"
            strokeWidth="5"
          />
        </>
      )}
    </svg>
  );
}

/** One colour per damage type, used on pins, chips and the list. */
const KIND_TONE: Record<string, string> = {
  Scratch: "bg-amber-500",
  Dent: "bg-sky-500",
  Scuff: "bg-orange-500",
  Crack: "bg-red-600",
  Rust: "bg-amber-800",
  "Paint damage": "bg-violet-500",
  Other: "bg-slate-500",
};
const tone = (kind: string) => KIND_TONE[kind] ?? "bg-slate-500";

function ViewTabs({
  view,
  views,
  counts,
  onChange,
}: {
  view: DamageView;
  views: readonly DamageView[];
  counts: Record<string, number>;
  onChange: (v: DamageView) => void;
}) {
  return (
    <div className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1 py-1" role="tablist">
      {views.map((v) => {
        const active = v === view;
        const n = counts[v] ?? 0;
        return (
          <button
            key={v}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(v)}
            className={`flex min-h-9 shrink-0 items-center gap-1.5 rounded-full px-3 text-sm font-semibold transition-all duration-200 ${active ? "bg-foreground text-background shadow-sm" : "bg-muted text-foreground"}`}
          >
            {DAMAGE_VIEW_LABELS[v]}
            {n > 0 && (
              <span
                className={`flex size-5 items-center justify-center rounded-full text-[11px] ${active ? "bg-background text-foreground" : "bg-foreground/10"}`}
              >
                {n}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

function DamageCanvas({
  marks,
  all,
  view,
  selected,
  fresh,
  onSelect,
  onAdd,
}: {
  marks: DamageMark[];
  all: DamageMark[];
  view: DamageView;
  selected: string;
  fresh?: string;
  onSelect: (id: string) => void;
  onAdd?: (x: number, y: number) => void;
}) {
  const here = marks.filter((m) => m.view === view);
  return (
    <div
      className={`relative isolate aspect-[5/3] w-full overflow-hidden rounded-2xl bg-muted/40 ${onAdd ? "cursor-crosshair" : ""}`}
      onClick={(e) => {
        if (!onAdd || e.target !== e.currentTarget.firstElementChild) return;
        const box = e.currentTarget.getBoundingClientRect();
        onAdd(
          ((e.clientX - box.left) / box.width) * 100,
          ((e.clientY - box.top) / box.height) * 100,
        );
      }}
    >
      <div
        className="absolute inset-0 p-2"
        {...(onAdd
          ? {
              role: "button",
              tabIndex: 0,
              "aria-label": "Tap the car to tag damage",
              onKeyDown: (e: React.KeyboardEvent) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onAdd(50, 50);
                }
              },
            }
          : {})}
      >
        <div className="pointer-events-none size-full">
          <CarOutline view={view} />
        </div>
      </div>
      {onAdd && here.length === 0 && (
        <p className="pointer-events-none absolute inset-x-0 bottom-2 text-center text-xs font-semibold text-muted-foreground">
          Tap the car where the damage is
        </p>
      )}
      {here.map((m) => {
        const n = all.indexOf(m) + 1;
        const active = selected === m.id;
        return (
          <button
            type="button"
            key={m.id}
            aria-label={`Damage ${n}: ${m.kind}`}
            aria-pressed={active}
            onClick={(e) => {
              e.stopPropagation();
              onSelect(active ? "" : m.id);
            }}
            className={`absolute z-10 flex -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white font-bold text-white shadow-md transition-all duration-200 ${tone(m.kind)} ${active ? "size-9 text-sm ring-4 ring-foreground/25" : "size-7 text-xs"} ${fresh === m.id ? "pin-drop" : ""}`}
            style={{ left: `${m.x}%`, top: `${m.y}%` }}
          >
            {fresh === m.id && (
              <span
                className={`pin-ring absolute inset-0 rounded-full ${tone(m.kind)}`}
                aria-hidden
              />
            )}
            <span className="relative">{n}</span>
          </button>
        );
      })}
    </div>
  );
}

export function CarDamageEditor({
  value,
  onChange,
}: {
  value: DamageMark[];
  onChange: (marks: DamageMark[]) => void;
}) {
  const [open, setOpen] = useState(value.length > 0);
  const [view, setView] = useState<DamageView>("top");
  const [selected, setSelected] = useState("");
  const [fresh, setFresh] = useState("");
  const mark = value.find((m) => m.id === selected);
  const counts = countBy(value, (m) => m.view);
  const full = value.length >= MAX_DAMAGE_MARKS;

  function add(x: number, y: number) {
    if (full) return;
    const m = newDamageMark(view, x, y);
    onChange([...value, m]);
    setSelected(m.id);
    setFresh(m.id);
  }
  function patch(update: Partial<DamageMark>) {
    onChange(value.map((m) => (m.id === selected ? { ...m, ...update } : m)));
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex w-full items-center gap-3 rounded-2xl border border-dashed border-border p-4 text-left transition-colors active:bg-muted"
      >
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-600">
          <span className="relative flex size-3">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-amber-500 opacity-60" />
            <span className="relative inline-flex size-3 rounded-full bg-amber-500" />
          </span>
        </span>
        <span className="min-w-0 flex-1 text-sm">
          <span className="block font-semibold">Any scratches or dents?</span>
          <span className="block text-muted-foreground">
            Tag them on the car. Buyers trust honest adverts.
          </span>
        </span>
        <ChevronDown className="size-4 text-muted-foreground" />
      </button>
    );
  }

  return (
    <section className="space-y-3 rounded-2xl border border-border p-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold">
          Bodywork damage{" "}
          <span className="font-normal text-muted-foreground">
            {value.length ? `· ${value.length} tagged` : "(optional)"}
          </span>
        </h3>
        {value.length === 0 && (
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="text-sm font-semibold text-muted-foreground"
          >
            No damage
          </button>
        )}
      </div>
      <ViewTabs
        view={view}
        views={DAMAGE_VIEWS}
        counts={counts}
        onChange={(v) => {
          setView(v);
          setSelected("");
        }}
      />
      <DamageCanvas
        marks={value}
        all={value}
        view={view}
        selected={selected}
        fresh={fresh}
        onSelect={setSelected}
        {...(full ? {} : { onAdd: add })}
      />

      {mark && (
        <div key={mark.id} className="panel-in space-y-3 rounded-2xl bg-muted/60 p-3">
          <div className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-2 text-sm font-semibold">
              <span
                className={`flex size-6 items-center justify-center rounded-full text-xs text-white ${tone(mark.kind)}`}
              >
                {value.indexOf(mark) + 1}
              </span>
              What is it?
            </span>
            <button
              type="button"
              aria-label="Remove this damage"
              onClick={() => {
                onChange(value.filter((m) => m.id !== selected));
                setSelected("");
              }}
              className="flex size-9 items-center justify-center rounded-full text-muted-foreground hover:bg-background hover:text-destructive"
            >
              <Trash2 className="size-4" />
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {DAMAGE_KINDS.map((kind) => {
              const on = mark.kind === kind;
              return (
                <button
                  key={kind}
                  type="button"
                  onClick={() => patch({ kind })}
                  className={`flex min-h-9 items-center gap-1.5 rounded-full border px-3 text-sm font-semibold transition-all duration-150 active:scale-95 ${on ? "border-foreground bg-foreground text-background" : "border-border bg-background"}`}
                >
                  <span className={`size-2.5 rounded-full ${tone(kind)}`} aria-hidden />
                  {kind}
                </button>
              );
            })}
          </div>
          <input
            aria-label="Damage details"
            maxLength={300}
            placeholder="Details (optional), e.g. small dent on the door"
            value={mark.note}
            onChange={(e) => patch({ note: e.target.value })}
            className="min-h-11 w-full rounded-xl border border-input bg-background px-3 text-sm"
          />
          <button
            type="button"
            onClick={() => setSelected("")}
            className="flex min-h-11 w-full items-center justify-center gap-1.5 rounded-full bg-primary text-sm font-bold text-primary-foreground"
          >
            <Check className="size-4" /> Done
          </button>
        </div>
      )}

      {value.length > 0 && !mark && (
        <DamageList
          marks={value}
          selected={selected}
          onPick={(m) => {
            setView(m.view);
            setSelected(m.id);
          }}
        />
      )}
      {full && <p className="text-xs text-muted-foreground">That's the most you can tag.</p>}
    </section>
  );
}

function DamageList({
  marks,
  selected,
  onPick,
}: {
  marks: DamageMark[];
  selected: string;
  onPick: (m: DamageMark) => void;
}) {
  return (
    <ol className="space-y-1.5">
      {marks.map((m, i) => (
        <li key={m.id}>
          <button
            type="button"
            onClick={() => onPick(m)}
            className={`flex w-full items-start gap-3 rounded-xl p-2.5 text-left text-sm transition-colors ${selected === m.id ? "bg-accent" : "bg-muted/50"}`}
          >
            <span
              className={`flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white ${tone(m.kind)}`}
            >
              {i + 1}
            </span>
            <span className="min-w-0 flex-1">
              <span className="font-semibold">{m.kind}</span>{" "}
              <span className="text-muted-foreground">· {DAMAGE_VIEW_LABELS[m.view]}</span>
              {m.note && <span className="mt-0.5 block break-words">{m.note}</span>}
            </span>
          </button>
        </li>
      ))}
    </ol>
  );
}

function countBy<T>(items: T[], key: (item: T) => string) {
  const out: Record<string, number> = {};
  for (const item of items) out[key(item)] = (out[key(item)] ?? 0) + 1;
  return out;
}

export function CarDamageDisplay({ value }: { value: unknown }) {
  const marks = readDamageMarks(value);
  const [view, setView] = useState<DamageView>(marks[0]?.view ?? "top");
  const [selected, setSelected] = useState("");
  if (!marks.length) return null;
  const views = DAMAGE_VIEWS.filter((v) => marks.some((m) => m.view === v));
  const kinds = Object.entries(countBy(marks, (m) => m.kind));
  return (
    <section className="mt-6 space-y-3 rounded-xl border border-border bg-card p-4 sm:p-5">
      <div>
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          <ShieldCheck className="size-5 text-emerald-600" aria-hidden /> Damage the seller tagged
        </h2>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {kinds.map(([kind, n]) => (
            <span
              key={kind}
              className="flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-1 text-xs font-semibold"
            >
              <span className={`size-2.5 rounded-full ${tone(kind)}`} aria-hidden />
              {n} {kind.toLowerCase()}
              {n > 1
                ? (({ Scratch: "es", Dent: "s", Scuff: "s", Crack: "s" } as Record<string, string>)[
                    kind
                  ] ?? "")
                : ""}
            </span>
          ))}
        </div>
      </div>
      {views.length > 1 && (
        <ViewTabs
          view={view}
          views={views}
          counts={countBy(marks, (m) => m.view)}
          onChange={(v) => {
            setView(v);
            setSelected("");
          }}
        />
      )}
      <DamageCanvas
        marks={marks}
        all={marks}
        view={view}
        selected={selected}
        fresh={selected}
        onSelect={setSelected}
      />
      <DamageList
        marks={marks}
        selected={selected}
        onPick={(m) => {
          setView(m.view);
          setSelected(m.id);
        }}
      />
    </section>
  );
}
