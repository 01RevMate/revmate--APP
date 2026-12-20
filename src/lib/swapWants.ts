import { APPROVED_VEHICLE_MAKES } from "./approvedVehicleMakes";
import { ukModelsForMake } from "./ukModels";

// Suggested Swaps, step 1: turn "What would you swap for?" wording into
// preferences the owner checks before anything is matched. Rules only, no
// AI: the text is data, never instructions. Anything we can't read with
// confidence is listed back to the owner instead of guessed.

export type Fuel = "petrol" | "diesel" | "hybrid" | "electric";
export type Gearbox = "manual" | "automatic";
export type CashTerms = "none" | "can_add" | "want_cash" | "either";

export type WantItem = { make: string; model: string | null; trim: string | null; source: string };
export type AvoidItem = { make: string; model: string | null; source: string };
type Sourced<T> = { value: T; source: string };

export type SwapPrefs = {
  wants: WantItem[];
  avoid: AvoidItem[];
  avoidFuels: Sourced<Fuel>[];
  needFuels: Sourced<Fuel>[];
  needGearbox: Sourced<Gearbox> | null;
  preferGearbox: Sourced<Gearbox> | null;
  maxMileage: Sourced<number> | null;
  minYear: Sourced<number> | null;
  cash: Sourced<CashTerms> | null;
  /** Clauses about a car they had or know, not one they want. */
  passing: string[];
  /** Clauses we couldn't turn into anything, shown so the owner can add them. */
  unread: string[];
  /** "Open to ideas" style wording with no named car. */
  vague: boolean;
};

export const EMPTY_PREFS: SwapPrefs = {
  wants: [],
  avoid: [],
  avoidFuels: [],
  needFuels: [],
  needGearbox: null,
  preferGearbox: null,
  maxMileage: null,
  minYear: null,
  cash: null,
  passing: [],
  unread: [],
  vague: false,
};

export const MAX_WANTS = 10;

export const FUEL_WORDS: Record<Fuel, string> = {
  petrol: "Petrol",
  diesel: "Diesel",
  hybrid: "Hybrid",
  electric: "Electric",
};
export const CASH_WORDS: Record<CashTerms, string> = {
  none: "Straight swap, no cash",
  can_add: "I can add cash",
  want_cash: "Cash to me only",
  either: "Cash either way",
};

const key = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "");

const MAKE_ALIASES: Record<string, string> = {
  vw: "Volkswagen",
  volkswagon: "Volkswagen",
  vdub: "Volkswagen",
  dub: "Volkswagen",
  merc: "Mercedes-Benz",
  mercs: "Mercedes-Benz",
  mercedes: "Mercedes-Benz",
  benz: "Mercedes-Benz",
  mercedesbenz: "Mercedes-Benz",
  beemer: "BMW",
  beamer: "BMW",
  bimmer: "BMW",
  bmws: "BMW",
  alfa: "Alfa Romeo",
  landy: "Land Rover",
  scooby: "Subaru",
  scoobie: "Subaru",
  subie: "Subaru",
  vauxhalls: "Vauxhall",
  audis: "Audi",
  fords: "Ford",
  hondas: "Honda",
  toyotas: "Toyota",
  porsches: "Porsche",
  mini: "MINI",
  seat: "SEAT",
  cupra: "CUPRA",
  skoda: "Skoda",
  citroen: "Citroen",
  ds: "DS AUTOMOBILES",
};

const MAKES = new Map<string, string>([
  ...APPROVED_VEHICLE_MAKES.map((make) => [key(make), make] as [string, string]),
  ...Object.entries(MAKE_ALIASES),
]);

/** The approved make name for any spelling we recognise, or null. */
export function canonicalMake(value: string): string | null {
  const k = key(value);
  if (!k) return null;
  return MAKES.get(k) ?? MAKES.get(k.replace(/s$/, "")) ?? fuzzy(k, MAKES);
}

function editDistance(a: string, b: string): number {
  if (Math.abs(a.length - b.length) > 2) return 3;
  const row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = row[0]!;
    row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const temp = row[j]!;
      row[j] = Math.min(row[j]! + 1, row[j - 1]! + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = temp;
    }
  }
  return row[b.length]!;
}

/** Misspellings: one slip for 5+ letters, two for 8+. Must be unique. */
function fuzzy(k: string, names: Map<string, string>): string | null {
  if (k.length < 5 || /\d/.test(k)) return null;
  const allowed = k.length >= 8 ? 2 : 1;
  const hits = new Set<string>();
  for (const [candidate, name] of names) {
    if (candidate.length >= 5 && !/\d/.test(candidate) && editDistance(k, candidate) <= allowed)
      hits.add(name);
  }
  return hits.size === 1 ? [...hits][0]! : null;
}

// Trims we can check in an advert's title. Single letters are left out on
// purpose ("R" alone is too easy to misread).
const TRIMS = [
  "gti",
  "gtd",
  "gte",
  "gt",
  "rs",
  "st",
  "st line",
  "type r",
  "vrs",
  "vxr",
  "gsi",
  "sri",
  "fr",
  "m sport",
  "amg",
  "amg line",
  "s line",
  "r line",
  "black edition",
  "sti",
  "wrx",
  "cupra",
  "nismo",
  "gr",
  "n line",
  "xr2",
  "xr3i",
  "cosworth",
  "quattro",
  "xdrive",
  "4motion",
];

// Model names that are everyday words: only read when the make is named.
const MODEL_STOPWORDS = new Set([
  "life",
  "spring",
  "born",
  "dawn",
  "ghost",
  "ocean",
  "expert",
  "traveller",
  "partner",
  "master",
  "california",
  "seal",
  "dolphin",
  "across",
  "rapid",
  "junior",
  "explorer",
  "ranger",
  "one",
  "space",
  "city",
  "sport",
  "cross",
  "e",
  "tx",
  "is",
  "ls",
  "es",
  "lc",
  "rc",
  "nx",
  "ct",
  "gs",
  "hs",
  "zs",
  "sl",
  "ka",
  "up",
  "id",
  "han",
  "tang",
  "v",
  "y",
]);

type ModelHit = { make: string; model: string };
const MODELS_BY_MAKE = new Map<string, { key: string; name: string }[]>(
  APPROVED_VEHICLE_MAKES.map((make) => [
    make,
    ukModelsForMake(make).map((name) => ({ key: key(name), name })),
  ]),
);
/** Models named without a make ("a Golf"), only when one make has them. */
const MODEL_ALONE = (() => {
  const seen = new Map<string, Set<string>>();
  for (const [make, models] of MODELS_BY_MAKE) {
    for (const m of models) {
      if (m.key.length < 3 || /^\d+$/.test(m.key) || MODEL_STOPWORDS.has(m.key)) continue;
      const set = seen.get(m.key) ?? new Set();
      set.add(`${make}\u0000${m.name}`);
      seen.set(m.key, set);
    }
  }
  const out = new Map<string, ModelHit>();
  for (const [k, set] of seen) {
    if (set.size !== 1) continue;
    const [make, model] = [...set][0]!.split("\u0000") as [string, string];
    out.set(k, { make, model });
  }
  out.set("rangerover", { make: "Land Rover", model: "Range Rover" });
  return out;
})();

/** Splits "Golf GTI" into the base model and a trim when both are known. */
function splitTrim(make: string, model: string): { model: string; trim: string | null } {
  const words = model.split(/\s+/);
  for (let cut = words.length - 1; cut >= 1; cut--) {
    const base = words.slice(0, cut).join(" ");
    const rest = words.slice(cut).join(" ").toLowerCase();
    if (TRIMS.includes(rest) && MODELS_BY_MAKE.get(make)?.some((m) => m.key === key(base)))
      return { model: base, trim: words.slice(cut).join(" ") };
  }
  return { model, trim: null };
}

type Token = { word: string; start: number };
function tokens(text: string): Token[] {
  return Array.from(text.matchAll(/[A-Za-z0-9][A-Za-z0-9.!+-]*/g), (m) => ({
    word: m[0].replace(/[.!]+$/, ""),
    start: m.index ?? 0,
  }));
}

type Car = { make: string; model: string | null; trim: string | null; at: number };

/** Finds named cars in one clause, longest names first. */
function findCars(clause: string): Car[] {
  const toks = tokens(clause);
  const cars: Car[] = [];
  let i = 0;
  while (i < toks.length) {
    let make: string | null = null;
    let used = 0;
    for (let n = Math.min(3, toks.length - i); n >= 1 && !make; n--) {
      const phrase = toks
        .slice(i, i + n)
        .map((t) => t.word)
        .join(" ");
      const k = key(phrase);
      // A known make, or a misspelling of one (only for whole single words).
      const hit =
        MAKES.get(k) ?? (n === 1 ? (MAKES.get(k.replace(/s$/, "")) ?? fuzzy(k, MAKES)) : null);
      if (hit) {
        make = hit;
        used = n;
      }
    }
    if (make) {
      const after = toks.slice(i + used);
      const model = matchModel(make, after);
      if (model) {
        const { model: base, trim } = splitTrim(make, model.name);
        cars.push({
          make,
          model: base,
          trim: trim ?? readTrim(after.slice(model.used)),
          at: toks[i]!.start,
        });
        i += used + model.used;
      } else {
        cars.push({ make, model: null, trim: null, at: toks[i]!.start });
        i += used;
      }
      continue;
    }
    // A model on its own ("a Golf GTI", "Range Rover").
    let alone: { hit: ModelHit; used: number } | null = null;
    for (let n = Math.min(3, toks.length - i); n >= 1 && !alone; n--) {
      const hit = MODEL_ALONE.get(
        key(
          toks
            .slice(i, i + n)
            .map((t) => t.word)
            .join(" "),
        ),
      );
      if (hit) alone = { hit, used: n };
    }
    if (alone) {
      const { model, trim } = splitTrim(alone.hit.make, alone.hit.model);
      cars.push({
        make: alone.hit.make,
        model,
        trim: trim ?? readTrim(toks.slice(i + alone.used)),
        at: toks[i]!.start,
      });
      i += alone.used;
      continue;
    }
    i += 1;
  }
  return cars;
}

function matchModel(make: string, after: Token[]): { name: string; used: number } | null {
  const models = MODELS_BY_MAKE.get(make) ?? [];
  for (let n = Math.min(4, after.length); n >= 1; n--) {
    const k = key(
      after
        .slice(0, n)
        .map((t) => t.word)
        .join(" "),
    );
    const exact =
      models.find((m) => m.key === k) ?? models.find((m) => m.key === k.replace(/s$/, ""));
    if (exact) return { name: exact.name, used: n };
    if (n === 1 && k.length >= 5) {
      const near = models.filter(
        (m) => m.key.length >= 5 && !/\d/.test(m.key) && editDistance(k, m.key) <= 1,
      );
      if (near.length === 1) return { name: near[0]!.name, used: 1 };
    }
  }
  return null;
}

function readTrim(after: Token[]): string | null {
  for (let n = Math.min(2, after.length); n >= 1; n--) {
    const phrase = after
      .slice(0, n)
      .map((t) => t.word)
      .join(" ");
    if (TRIMS.includes(phrase.toLowerCase()))
      return phrase.length <= 4 ? phrase.toUpperCase() : phrase;
  }
  return null;
}

const NEGATION =
  /\b(no|not|non|never|nothing|avoid|except|without|don'?t want|do not want|won'?t|wouldn'?t|not interested|no interest|no thanks|no to)\b/i;
const PASSING =
  /\b(last car|previous car|old car|first car|used to (?:have|own|run|drive)|i(?:'ve| have)? had|had (?:a|an|one)|was a|grew up|my (?:dad|mum|mom|brother|sister|mate|wife|husband|partner|son|daughter)|reminds? me|sold my)\b/i;
const VAGUE =
  /\b(open to (?:ideas|offers|anything|all)|anything|try me|surprise me|whatever|what have you got|offers?|any car|all considered)\b/i;
const PREFER =
  /\b(prefer(?:red|ably)?|ideally|would like|bonus|nice to have|if possible|rather)\b/i;

const FUEL_PATTERNS: [Fuel, RegExp][] = [
  ["diesel", /\b(diesels?|tdi|cdti|crdi|hdi|dci|tdci|bluehdi)\b/i],
  ["petrol", /\b(petrols?|tsi|tfsi|ecoboost)\b/i],
  ["hybrid", /\b(hybrids?|phev|plug-?in)\b/i],
  ["electric", /\b(electric|evs?|bev)\b/i],
];
const MANUAL = /\b(manuals?|stick|six speed manual)\b/i;
const AUTO = /\b(autos?|automatics?|dsg|tiptronic|pdk)\b/i;

function cashTerms(text: string): CashTerms | null {
  const t = text.toLowerCase();
  if (/\bcash either (?:way|side)\b|\beither way\b.*\bcash\b|\bcash\b.*\beither way\b/.test(t))
    return "either";
  if (
    /\b(cash (?:my way|to me|my end|my side|on top to me)|plus cash to me|you (?:add|top up|pay)|cash your end|want cash|with cash to me|\+\s*cash to me)\b/.test(
      t,
    )
  )
    return "want_cash";
  if (
    /\b(i (?:can|could|will|'ll|can'?t) (?:add|top up|chuck in|put in)|i'?ll (?:add|top up)|cash (?:your way|from me|to you)|plus cash from me|can add (?:£|cash|some)|cash my side to you)\b/.test(
      t,
    )
  ) {
    return /\bcan'?t\b/.test(t) ? "none" : "can_add";
  }
  if (/\b(straight swap|no cash|swap straight|like for like)\b/.test(t)) return "none";
  return null;
}

function clauses(text: string): string[] {
  return text
    .split(/[\n,;.!?]+|\s(?:but|however|although)\s|\s[-–—]\s/i)
    .map((c) => c.replace(/\s+/g, " ").trim())
    .filter((c) => c.length > 0)
    .slice(0, 40);
}

const sameCar = (
  a: { make: string; model: string | null },
  b: { make: string; model: string | null },
) => a.make === b.make && (a.model ?? "") === (b.model ?? "");

/** Reads the wording. Nothing here is trusted until the owner confirms it. */
export function readSwapWants(input: string | null | undefined): SwapPrefs {
  const prefs: SwapPrefs = structuredClone(EMPTY_PREFS);
  const text = (input ?? "").slice(0, 1200);
  if (/^\s*open to ideas\b/i.test(text) && text.length < 60) return { ...prefs, vague: true };

  for (const clause of clauses(text)) {
    const cash = cashTerms(clause);
    if (cash) prefs.cash = { value: cash, source: clause };
    if (PASSING.test(clause)) {
      prefs.passing.push(clause);
      continue;
    }

    const cars = findCars(clause);
    const neg = NEGATION.exec(clause);
    // "No diesels" negates what follows; "BMWs not interested" what came before.
    const negFrom = neg ? (cars.some((c) => c.at > neg.index) ? neg.index : -1) : null;
    const negated = (at: number) => negFrom !== null && at >= negFrom;
    let used = Boolean(cash);

    for (const car of cars) {
      used = true;
      if (negated(car.at)) {
        if (!prefs.avoid.some((a) => sameCar(a, car)))
          prefs.avoid.push({ make: car.make, model: car.model, source: clause });
      } else if (
        prefs.wants.length < MAX_WANTS &&
        !prefs.wants.some((w) => sameCar(w, car) && (w.trim ?? "") === (car.trim ?? ""))
      ) {
        prefs.wants.push({ make: car.make, model: car.model, trim: car.trim, source: clause });
      }
    }

    for (const [fuel, pattern] of FUEL_PATTERNS) {
      const m = pattern.exec(clause);
      if (!m) continue;
      used = true;
      if (neg) {
        if (!prefs.avoidFuels.some((f) => f.value === fuel))
          prefs.avoidFuels.push({ value: fuel, source: clause });
      } else if (!PREFER.test(clause) && !prefs.needFuels.some((f) => f.value === fuel))
        prefs.needFuels.push({ value: fuel, source: clause });
    }

    const manual = MANUAL.test(clause);
    const auto = AUTO.test(clause);
    if (manual !== auto) {
      used = true;
      const said: Gearbox = manual ? "manual" : "automatic";
      const other: Gearbox = manual ? "automatic" : "manual";
      if (neg) prefs.needGearbox = { value: other, source: clause };
      else if (PREFER.test(clause)) prefs.preferGearbox = { value: said, source: clause };
      else prefs.needGearbox = { value: said, source: clause };
    }

    const miles =
      /\b(?:under|below|less than|max(?:imum)?|up to|no more than|<)\s*(\d{1,3}(?:,\d{3})+|\d{1,6})\s*(k)?\s*(?:miles|mi)\b/i.exec(
        clause,
      );
    if (miles) {
      const value = Number(miles[1]!.replace(/,/g, "")) * (miles[2] ? 1000 : 1);
      if (value >= 1000 && value <= 400000) {
        prefs.maxMileage = { value, source: clause };
        used = true;
      }
    }
    const year =
      /\b((?:19|20)\d{2})\s*(?:\+|or newer|or later|onwards|and newer|and up|plus)/i.exec(clause) ??
      /\b(?:newer than|after|post)\s*((?:19|20)\d{2})\b/i.exec(clause);
    if (year) {
      const value = Number(year[1]) + (/newer than|after|post/i.test(year[0]) ? 1 : 0);
      if (value >= 1950 && value <= 2100) {
        prefs.minYear = { value, source: clause };
        used = true;
      }
    }

    if (!used) {
      if (VAGUE.test(clause)) prefs.vague = true;
      else if (clause.length >= 3) prefs.unread.push(clause.slice(0, 120));
    }
  }
  // A make that is both wanted and avoided (e.g. "BMW but no M3") keeps both:
  // the avoid is narrower. A plain contradiction keeps only the avoid.
  prefs.wants = prefs.wants.filter(
    (w) =>
      !prefs.avoid.some(
        (a) =>
          a.make === w.make &&
          (a.model === null || a.model === w.model) &&
          !(a.model !== null && w.model === null),
      ),
  );
  if (prefs.wants.length) prefs.vague = false;
  return prefs;
}

/** Plain-English label for a car preference. */
export function carLabel(item: {
  make: string;
  model: string | null;
  trim?: string | null;
}): string {
  return [item.make, item.model, item.trim].filter(Boolean).join(" ");
}

/** What gets saved: the owner-checked preferences, minus the reading notes. */
export type ConfirmedPrefs = {
  wants: { make: string; model: string | null; trim: string | null }[];
  avoid: { make: string; model: string | null }[];
  avoid_fuels: Fuel[];
  need_fuels: Fuel[];
  need_gearbox: Gearbox | null;
  prefer_gearbox: Gearbox | null;
  max_mileage: number | null;
  min_year: number | null;
  cash: CashTerms | null;
};

export function toConfirmed(p: SwapPrefs): ConfirmedPrefs {
  return {
    wants: p.wants.slice(0, MAX_WANTS).map(({ make, model, trim }) => ({ make, model, trim })),
    avoid: p.avoid.slice(0, MAX_WANTS).map(({ make, model }) => ({ make, model })),
    avoid_fuels: [...new Set(p.avoidFuels.map((f) => f.value))],
    need_fuels: [...new Set(p.needFuels.map((f) => f.value))],
    need_gearbox: p.needGearbox?.value ?? null,
    prefer_gearbox: p.needGearbox ? null : (p.preferGearbox?.value ?? null),
    max_mileage: p.maxMileage?.value ?? null,
    min_year: p.minYear?.value ?? null,
    cash: p.cash?.value ?? null,
  };
}

/** Turns saved preferences back into the editable form (sources are gone). */
export function fromConfirmed(c: ConfirmedPrefs): SwapPrefs {
  const src = "Saved";
  return {
    ...structuredClone(EMPTY_PREFS),
    wants: c.wants.map((w) => ({ ...w, source: src })),
    avoid: c.avoid.map((a) => ({ ...a, source: src })),
    avoidFuels: c.avoid_fuels.map((value) => ({ value, source: src })),
    needFuels: c.need_fuels.map((value) => ({ value, source: src })),
    needGearbox: c.need_gearbox ? { value: c.need_gearbox, source: src } : null,
    preferGearbox: c.prefer_gearbox ? { value: c.prefer_gearbox, source: src } : null,
    maxMileage: c.max_mileage ? { value: c.max_mileage, source: src } : null,
    minYear: c.min_year ? { value: c.min_year, source: src } : null,
    cash: c.cash ? { value: c.cash, source: src } : null,
  };
}

/** Removes contact details and links before any text leaves RevMate. */
export function stripPersonal(text: string): string {
  return text
    .replace(/https?:\/\/\S+|www\.\S+/gi, "[link]")
    .replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, "[email]")
    .replace(/(?:\+?44\s?|\b0)\d(?:[\s-]?\d){8,9}\b/g, "[phone]")
    .replace(/@[a-z0-9_.]{2,30}/gi, "[handle]")
    .slice(0, 600);
}

export type AiCar = {
  make: string;
  model: string | null;
  trim: string | null;
  source: string;
  exclude: boolean;
};

/**
 * Keeps only AI-read cars we can stand behind: a make we know, and source
 * wording that really appears in what the owner wrote. Everything else is
 * dropped, so the AI can add suggestions but never invent or decide.
 */
export function checkAiCars(
  cars: AiCar[],
  text: string,
): { wants: WantItem[]; avoid: AvoidItem[] } {
  const haystack = text.toLowerCase().replace(/\s+/g, " ");
  const wants: WantItem[] = [];
  const avoid: AvoidItem[] = [];
  for (const car of cars.slice(0, MAX_WANTS * 2)) {
    const make = canonicalMake(car.make ?? "");
    const source = (car.source ?? "").trim().replace(/\s+/g, " ");
    if (!make || source.length < 2 || !haystack.includes(source.toLowerCase())) continue;
    const model = car.model?.trim().slice(0, 60) || null;
    const trim = car.trim?.trim().slice(0, 40) || null;
    if (car.exclude) avoid.push({ make, model, source });
    else wants.push({ make, model, trim, source });
  }
  return { wants: wants.slice(0, MAX_WANTS), avoid: avoid.slice(0, MAX_WANTS) };
}

export type PrefChip = {
  key: string;
  label: string;
  kind: "want" | "avoid" | "extra";
  source: string;
};

const GEARBOX_WORD: Record<Gearbox, string> = { manual: "Manual", automatic: "Automatic" };

/** Everything we read, as short chips the owner can tap away. */
export function prefChips(p: SwapPrefs): PrefChip[] {
  const chips: PrefChip[] = [];
  p.wants.forEach((w, i) =>
    chips.push({ key: `w${i}`, label: carLabel(w), kind: "want", source: w.source }),
  );
  p.avoid.forEach((a, i) =>
    chips.push({ key: `a${i}`, label: `No ${carLabel(a)}`, kind: "avoid", source: a.source }),
  );
  p.avoidFuels.forEach((f) =>
    chips.push({
      key: `af-${f.value}`,
      label: `No ${FUEL_WORDS[f.value].toLowerCase()}`,
      kind: "avoid",
      source: f.source,
    }),
  );
  p.needFuels.forEach((f) =>
    chips.push({
      key: `nf-${f.value}`,
      label: `${FUEL_WORDS[f.value]} only`,
      kind: "extra",
      source: f.source,
    }),
  );
  if (p.needGearbox)
    chips.push({
      key: "ng",
      label: `${GEARBOX_WORD[p.needGearbox.value]} only`,
      kind: "extra",
      source: p.needGearbox.source,
    });
  if (p.preferGearbox)
    chips.push({
      key: "pg",
      label: `${GEARBOX_WORD[p.preferGearbox.value]} preferred`,
      kind: "extra",
      source: p.preferGearbox.source,
    });
  if (p.maxMileage)
    chips.push({
      key: "mm",
      label: `Under ${p.maxMileage.value.toLocaleString("en-GB")} miles`,
      kind: "extra",
      source: p.maxMileage.source,
    });
  if (p.minYear)
    chips.push({
      key: "my",
      label: `${p.minYear.value} or newer`,
      kind: "extra",
      source: p.minYear.source,
    });
  if (p.cash)
    chips.push({
      key: "cash",
      label: CASH_WORDS[p.cash.value],
      kind: "extra",
      source: p.cash.source,
    });
  return chips;
}

export function removeChip(p: SwapPrefs, key: string): SwapPrefs {
  const next = { ...p };
  if (key.startsWith("w")) next.wants = p.wants.filter((_, i) => `w${i}` !== key);
  else if (key.startsWith("af-"))
    next.avoidFuels = p.avoidFuels.filter((f) => `af-${f.value}` !== key);
  else if (key.startsWith("a")) next.avoid = p.avoid.filter((_, i) => `a${i}` !== key);
  else if (key.startsWith("nf-"))
    next.needFuels = p.needFuels.filter((f) => `nf-${f.value}` !== key);
  else if (key === "ng") next.needGearbox = null;
  else if (key === "pg") next.preferGearbox = null;
  else if (key === "mm") next.maxMileage = null;
  else if (key === "my") next.minYear = null;
  else if (key === "cash") next.cash = null;
  return next;
}

/** Adds what the owner typed ("Golf R, no diesels") on top of what's there. */
export function addTyped(p: SwapPrefs, typed: string): { prefs: SwapPrefs; added: number } {
  const t = readSwapWants(typed);
  const wants = [...p.wants];
  for (const w of t.wants) if (!wants.some((x) => carLabel(x) === carLabel(w))) wants.push(w);
  const avoid = [...p.avoid];
  for (const a of t.avoid) if (!avoid.some((x) => carLabel(x) === carLabel(a))) avoid.push(a);
  const avoidFuels = [
    ...p.avoidFuels.filter((f) => !t.needFuels.some((n) => n.value === f.value)),
    ...t.avoidFuels.filter((f) => !p.avoidFuels.some((x) => x.value === f.value)),
  ];
  const needFuels = [
    ...p.needFuels.filter((f) => !t.avoidFuels.some((n) => n.value === f.value)),
    ...t.needFuels.filter((f) => !p.needFuels.some((x) => x.value === f.value)),
  ];
  const prefs: SwapPrefs = {
    ...p,
    wants: wants
      .filter(
        (w) => !avoid.some((a) => a.make === w.make && (a.model === null || a.model === w.model)),
      )
      .slice(0, MAX_WANTS),
    avoid: avoid.slice(0, MAX_WANTS),
    avoidFuels,
    needFuels,
    needGearbox: t.needGearbox ?? (t.preferGearbox ? null : p.needGearbox),
    preferGearbox: t.preferGearbox ?? (t.needGearbox ? null : p.preferGearbox),
    maxMileage: t.maxMileage ?? p.maxMileage,
    minYear: t.minYear ?? p.minYear,
    cash: t.cash ?? p.cash,
    vague: false,
  };
  return { prefs, added: prefChips(t).length };
}
