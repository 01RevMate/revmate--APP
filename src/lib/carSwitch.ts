import { CAR_MAKES } from "@/lib/carLogos";

/**
 * "Switched" posts: when a member says they've changed car, they can share
 * old → new. The body's first line carries both cars in plain text, so the
 * post still reads fine anywhere and needs no new database column.
 */
export const SWITCH_PREFIX = "🔁 Switched:";

type CarLike = { make: string | null; model: string | null; year?: number | null };

export function carName(car: CarLike) {
  return [car.make, car.model].filter(Boolean).join(" ").trim();
}

export function switchPostBody(from: CarLike, to: CarLike, note = "") {
  const line = `${SWITCH_PREFIX} ${carName(from)} → ${carName(to)}`;
  const extra = note.trim();
  return extra ? `${line}\n\n${extra}` : line;
}

/** The make a car name starts with, from the known list (longest wins). */
export function makeOf(name: string): string | null {
  const lower = name.toLowerCase();
  let best: string | null = null;
  for (const make of CAR_MAKES) {
    const m = make.toLowerCase();
    if ((lower === m || lower.startsWith(`${m} `)) && (!best || make.length > best.length)) {
      best = make;
    }
  }
  return best;
}

export type ParsedSwitch = {
  from: string;
  to: string;
  fromMake: string | null;
  toMake: string | null;
  /** The rest of the post, without the switch line. */
  rest: string;
};

export function parseSwitchPost(body: string | null | undefined): ParsedSwitch | null {
  if (!body?.startsWith(SWITCH_PREFIX)) return null;
  const [first = "", ...others] = body.split("\n");
  const match = /^🔁 Switched: (.+?) → (.+)$/.exec(first.trim());
  if (!match) return null;
  const from = match[1]!.trim();
  const to = match[2]!.trim();
  return {
    from,
    to,
    fromMake: makeOf(from),
    toMake: makeOf(to),
    rest: others.join("\n").trim(),
  };
}
