import { useState } from "react";
import { ChevronDown, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DAMAGE_KINDS, DAMAGE_VIEWS, DAMAGE_VIEW_LABELS, MAX_DAMAGE_MARKS, newDamageMark, readDamageMarks, type DamageMark, type DamageView } from "@/lib/carDamage";

/** Generic inspection outlines, not a model-specific or verified inspection. */
function CarOutline({ view }: { view: DamageView }) {
  return <svg viewBox="0 0 400 240" className="h-full w-full text-muted-foreground" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
    {view === "top" ? <>
      <path d="M118 30 Q200 12 282 30 L292 58 L292 190 Q286 218 270 220 L130 220 Q114 218 108 190 L108 58 Z" className="fill-background" />
      <path d="M120 70 Q200 45 280 70 L270 108 L130 108 Z M130 165 L270 165 L280 192 Q200 209 120 192 Z M130 112 L270 112 L270 161 L130 161 Z" className="fill-muted" />
      <path d="M115 42 Q200 30 285 42 M110 82 L92 85 L92 95 L108 95 M290 82 L308 85 L308 95 L292 95 M117 112 L117 161 M283 112 L283 161" />
      <path d="M108 50 L102 50 L102 75 L108 75 M292 50 L298 50 L298 75 L292 75 M108 177 L102 177 L102 200 L108 200 M292 177 L298 177 L298 200 L292 200" strokeWidth="5" />
    </> : view === "left" || view === "right" ? <g transform={view === "right" ? "translate(400 0) scale(-1 1)" : undefined}>
      <path d="M32 157 L42 126 L90 117 L133 77 Q140 70 157 70 L242 70 Q257 73 291 116 L350 127 Q365 134 369 160 L366 183 L328 183 Q324 145 301 145 Q275 145 274 183 L122 183 Q120 145 96 145 Q70 145 69 183 L33 179 Z" className="fill-background" />
      <path d="M104 117 L141 82 L183 82 L183 117 Z M194 82 L239 82 L274 117 L194 117 Z" className="fill-muted" />
      <circle cx="96" cy="178" r="25" className="fill-muted" /><circle cx="301" cy="178" r="25" className="fill-muted" />
      <circle cx="96" cy="178" r="13" /><circle cx="301" cy="178" r="13" />
      <path d="M183 123 L183 176 M267 123 L267 168 M154 131 L169 131 M244 131 L255 131 M43 142 L69 142 M342 145 L364 145" />
    </g> : <>
      <path d="M88 185 L82 130 L106 98 L130 52 Q200 40 270 52 L294 98 L318 130 L312 185 Z" className="fill-background" />
      <path d="M121 94 L139 62 Q200 53 261 62 L279 94 Z" className="fill-muted" />
      <path d="M82 114 L65 114 L65 124 L85 126 M318 114 L335 114 L335 124 L315 126 M90 166 L310 166" />
      <path d="M96 120 L141 120 L141 137 L96 137 Z M259 120 L304 120 L304 137 L259 137 Z" className="fill-muted" />
      <rect x="172" y="144" width="56" height="18" rx="3" />
      {view === "front" ? <path d="M153 119 L247 119 L241 135 L159 135 Z M134 174 L266 174" /> : <path d="M96 102 Q200 112 304 102 M112 152 L288 152" />}
      <path d="M90 185 L90 201 L113 201 L113 185 M287 185 L287 201 L310 201 L310 185" strokeWidth="5" />
    </>}
  </svg>;
}

function DamageCanvas({ marks, view, selected, onSelect, onAdd }: { marks: DamageMark[]; view: DamageView; selected: string; onSelect: (id: string) => void; onAdd?: (x: number, y: number) => void }) {
  return <div className="relative isolate aspect-[5/3] w-full overflow-hidden rounded-md bg-muted/40">
    <CarOutline view={view} />
    {onAdd && <Button type="button" variant="ghost" aria-label="Mark damage on car" className="absolute inset-0 z-0 h-full w-full p-0 hover:bg-transparent" onClick={(e) => {
      const box = e.currentTarget.getBoundingClientRect();
      onAdd(e.detail === 0 ? 50 : (e.clientX - box.left) / box.width * 100, e.detail === 0 ? 50 : (e.clientY - box.top) / box.height * 100);
    }} />}
    {marks.map((m, i) => m.view === view && <Button type="button" key={m.id} size="icon" variant={selected === m.id ? "default" : "destructive"} aria-label={`Damage ${i + 1}: ${m.kind}`} aria-pressed={selected === m.id} className="absolute z-10 h-8 w-8 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-background text-xs shadow-sm" style={{ left: `${m.x}%`, top: `${m.y}%` }} onClick={() => onSelect(m.id)}>{i + 1}</Button>)}
  </div>;
}

export function CarDamageEditor({ value, onChange }: { value: DamageMark[]; onChange: (marks: DamageMark[]) => void }) {
  const [view, setView] = useState<DamageView>("top");
  const [selected, setSelected] = useState("");
  const mark = value.find((m) => m.id === selected);
  function add(x: number, y: number) {
    if (value.length >= MAX_DAMAGE_MARKS) return;
    const m = newDamageMark(view, x, y); onChange([...value, m]); setSelected(m.id);
  }
  function patch(update: Partial<DamageMark>) { onChange(value.map((m) => m.id === selected ? { ...m, ...update } : m)); }
  return <details className="border-y border-border py-3">
    <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-semibold">Bodywork damage (optional)<span className="flex items-center gap-2 text-muted-foreground">{value.length || ""}<ChevronDown className="size-4" /></span></summary>
    <div className="mt-4 space-y-3">
      <label className="flex items-center justify-between gap-3 text-sm"><span>Car view</span><select aria-label="Damage car view" value={view} onChange={(e) => { setView(e.target.value as DamageView); setSelected(""); }} className="rounded-md border border-input bg-background px-3 py-2">{DAMAGE_VIEWS.map((v) => <option key={v} value={v}>{DAMAGE_VIEW_LABELS[v]}</option>)}</select></label>
      <DamageCanvas marks={value} view={view} selected={selected} onSelect={setSelected} {...(value.length < MAX_DAMAGE_MARKS ? { onAdd: add } : {})} />
      <Button type="button" variant="outline" disabled={value.length >= MAX_DAMAGE_MARKS} onClick={() => add(50, 50)}><Plus /> Add damage</Button>
      {mark && <div className="space-y-3 rounded-md bg-muted/50 p-3">
        <div className="flex items-center justify-between gap-3"><span className="text-sm font-semibold">Damage {value.indexOf(mark) + 1}</span><Button type="button" variant="ghost" size="icon" aria-label="Remove selected damage" onClick={() => { onChange(value.filter((m) => m.id !== selected)); setSelected(""); }}><Trash2 /></Button></div>
        <label className="block space-y-1 text-sm"><span>Damage type</span><select aria-label="Damage type" value={mark.kind} onChange={(e) => patch({ kind: e.target.value })} className="w-full rounded-md border border-input bg-background px-3 py-2">{DAMAGE_KINDS.map((kind) => <option key={kind}>{kind}</option>)}</select></label>
        <label className="block space-y-1 text-sm"><span>Details (optional)</span><Input aria-label="Damage details" maxLength={300} placeholder="Small dent on the passenger door" value={mark.note} onChange={(e) => patch({ note: e.target.value })} /></label>
      </div>}
      {value.length > 0 && <div className="flex flex-wrap gap-2">{value.map((m, i) => <Button type="button" key={m.id} variant={selected === m.id ? "secondary" : "outline"} size="sm" onClick={() => { setView(m.view); setSelected(m.id); }}>{i + 1}. {m.kind}</Button>)}</div>}
    </div>
  </details>;
}

export function CarDamageDisplay({ value }: { value: unknown }) {
  const marks = readDamageMarks(value);
  const [view, setView] = useState<DamageView>(marks[0]?.view ?? "top");
  const [selected, setSelected] = useState("");
  if (!marks.length) return null;
  return <section className="mt-6 border-y border-border py-5">
    <h2 className="text-lg font-semibold">Reported bodywork damage</h2>
    <div className="my-3 flex flex-wrap gap-2">{DAMAGE_VIEWS.filter((v) => marks.some((m) => m.view === v)).map((v) => <Button type="button" key={v} variant={view === v ? "secondary" : "outline"} size="sm" onClick={() => setView(v)}>{DAMAGE_VIEW_LABELS[v]}</Button>)}</div>
    <DamageCanvas marks={marks} view={view} selected={selected} onSelect={setSelected} />
    <ol className="mt-3 space-y-2">{marks.map((m, i) => <li key={m.id} className={`rounded-md p-3 text-sm ${selected === m.id ? "bg-accent" : "bg-muted/50"}`}><Button type="button" variant="link" className="h-auto max-w-full justify-start whitespace-normal p-0 text-left" onClick={() => { setView(m.view); setSelected(m.id); }}>{i + 1}. {m.kind} · {DAMAGE_VIEW_LABELS[m.view]}</Button>{m.note && <p className="mt-1 break-words">{m.note}</p>}</li>)}</ol>
  </section>;
}