export const DAMAGE_VIEWS = ["top", "left", "right", "front", "rear"] as const;
export type DamageView = typeof DAMAGE_VIEWS[number];
export const DAMAGE_VIEW_LABELS: Record<DamageView, string> = { top: "Above", left: "Left side", right: "Right side", front: "Front", rear: "Rear" };
export const DAMAGE_KINDS = ["Scratch", "Dent", "Scuff", "Crack", "Rust", "Paint damage", "Other"] as const;
export type DamageMark = { id: string; view: DamageView; x: number; y: number; kind: string; note: string };
export const MAX_DAMAGE_MARKS = 30;

/** Ignore malformed historical/remote input rather than breaking an advert. */
export function readDamageMarks(value: unknown): DamageMark[] {
  if (!Array.isArray(value)) return [];
  const ids = new Set<string>();
  return value.flatMap((item): DamageMark[] => {
    if (!item || typeof item !== "object") return [];
    const m = item as Record<string, unknown>;
    if (typeof m["id"] !== "string" || !m["id"] || ids.has(m["id"]) ||
      !DAMAGE_VIEWS.includes(m["view"] as DamageView) ||
      typeof m["x"] !== "number" || !Number.isFinite(m["x"]) || m["x"] < 0 || m["x"] > 100 ||
      typeof m["y"] !== "number" || !Number.isFinite(m["y"]) || m["y"] < 0 || m["y"] > 100 ||
      typeof m["kind"] !== "string" || !DAMAGE_KINDS.includes(m["kind"] as typeof DAMAGE_KINDS[number])) return [];
    ids.add(m["id"]);
    return [{ id: m["id"].slice(0, 80), view: m["view"] as DamageView, x: m["x"], y: m["y"], kind: m["kind"], note: typeof m["note"] === "string" ? m["note"].slice(0, 300) : "" }];
  }).slice(0, MAX_DAMAGE_MARKS);
}

export function newDamageMark(view: DamageView, x: number, y: number): DamageMark {
  return { id: crypto.randomUUID(), view, x: Math.max(3, Math.min(97, x)), y: Math.max(3, Math.min(97, y)), kind: "Scratch", note: "" };
}