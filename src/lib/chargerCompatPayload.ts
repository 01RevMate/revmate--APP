// What the AI charger compatibility check may send to the AI provider.
// Only allowlisted structured fields: no host ids (each host becomes a
// per-request alias h1, h2…), no host notes, no garage car id or ownership
// status. Results are mapped back to the real host on our server.

export type CompatHostInput = { host_id: string; connector: string; kw: number; fits: string };
export type CompatCarInput = {
  make?: string | null;
  model?: string | null;
  year?: number | string | null;
  trim?: string | null;
  spec?: string | null;
  engine?: string | null;
  fuel_type?: string | null;
} | null;

const HOST_CONNECTORS = ["type2_socket", "type2_tethered", "three_pin"] as const;
const FITS = ["small", "large", "van"] as const;
const DRIVER_CONNECTORS = ["type2", "three_pin", "not_sure"] as const;

const pick = <T extends string>(v: unknown, allowed: readonly T[], fallback: T): T =>
  (allowed as readonly unknown[]).includes(v) ? (v as T) : fallback;
const text = (v: unknown, max: number) =>
  typeof v === "string" && v.trim() ? v.trim().slice(0, max) : null;

export type CompatPayload = {
  driver_car:
    | {
        make: string | null;
        model: string | null;
        year: number | null;
        trim: string | null;
        spec: string | null;
        engine: string | null;
        fuel_type: string | null;
        connector: (typeof DRIVER_CONNECTORS)[number];
      }
    | "not saved";
  hosts: { ref: string; connector: string; kw: number; fits: string }[];
};

/** Builds the provider payload and the alias → real host id map (kept on our server). */
export function buildCompatPayload(
  car: CompatCarInput,
  connector: unknown,
  hosts: CompatHostInput[],
): { payload: CompatPayload; refs: Map<string, string> } {
  const refs = new Map<string, string>();
  const out = hosts.slice(0, 25).map((h, i) => {
    const ref = `h${i + 1}`;
    refs.set(ref, String(h.host_id));
    const kw = Number(h.kw);
    return {
      ref,
      connector: (HOST_CONNECTORS as readonly unknown[]).includes(h.connector)
        ? h.connector
        : "not_sure",
      kw: Number.isFinite(kw) && kw > 0 && kw <= 50 ? Math.round(kw * 10) / 10 : 0,
      fits: (FITS as readonly unknown[]).includes(h.fits) ? h.fits : "unknown",
    };
  });
  const year = Number(car?.year);
  return {
    payload: {
      driver_car: car
        ? {
            make: text(car.make, 40),
            model: text(car.model, 60),
            year: Number.isInteger(year) && year >= 1900 && year <= 2100 ? year : null,
            trim: text(car.trim, 80),
            spec: text(car.spec, 100),
            engine: text(car.engine, 80),
            fuel_type: text(car.fuel_type, 20),
            connector: pick(connector, DRIVER_CONNECTORS, "not_sure"),
          }
        : "not saved",
      hosts: out,
    },
    refs,
  };
}

/** Maps the AI's results back to real host ids; unknown or repeated aliases are dropped. */
export function mapCompatResults<R extends { host_id: string }>(
  results: R[],
  refs: Map<string, string>,
): R[] {
  const seen = new Set<string>();
  const out: R[] = [];
  for (const r of results) {
    const real = refs.get(r.host_id);
    if (!real || seen.has(real)) continue;
    seen.add(real);
    out.push({ ...r, host_id: real });
  }
  return out;
}
