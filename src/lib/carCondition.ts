/**
 * How a car runs: "Spares or repairs" and "Non-runner" adverts get a clear
 * badge so buyers don't have to read the description to find out. Saved in
 * `listings.car_condition` (0111); until then, and for older adverts, the
 * badge is read from the advert's own wording.
 */
export const CAR_CONDITIONS = ["spares_repairs", "non_runner"] as const;
export type CarCondition = (typeof CAR_CONDITIONS)[number];

export const CAR_CONDITION_INFO: Record<
  CarCondition,
  { label: string; short: string; hint: string; tone: string }
> = {
  spares_repairs: {
    label: "Spares or repairs",
    short: "Spares/repairs",
    hint: "Runs, but needs work",
    tone: "bg-amber-500 text-white",
  },
  non_runner: {
    label: "Non-runner",
    short: "Non-runner",
    hint: "Doesn't start or drive",
    tone: "bg-red-600 text-white",
  },
};

export function readCarCondition(value: unknown): CarCondition | null {
  return CAR_CONDITIONS.includes(value as CarCondition) ? (value as CarCondition) : null;
}

const NON_RUNNER =
  /\bnon[\s-]?runn(er|ing)\b|\bnot\s+running\b|\b(doesn'?t|does\s+not|won'?t|will\s+not)\s+(start|run|drive|turn\s+over)\b/i;
const SPARES =
  /\bspares?\s*(or|and|&|\/)\s*repairs?\b|\bs\s*\/\s*r\b|\bproject\s+car\b.*\bneeds\s+work\b/i;

/** Read from the advert's wording, for adverts without the saved field. */
export function conditionFromText(...parts: (string | null | undefined)[]): CarCondition | null {
  const text = parts.filter(Boolean).join(" \n ");
  if (!text) return null;
  if (NON_RUNNER.test(text)) return "non_runner";
  if (SPARES.test(text)) return "spares_repairs";
  return null;
}

/** The saved choice wins; otherwise the wording. Cars only. */
export function listingCondition(listing: {
  type?: string | null;
  car_condition?: unknown;
  title?: string | null;
  headline?: string | null;
  description?: string | null;
}): CarCondition | null {
  if (listing.type && listing.type !== "car") return null;
  return (
    readCarCondition(listing.car_condition) ??
    conditionFromText(listing.title, listing.headline, listing.description)
  );
}
