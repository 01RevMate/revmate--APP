export const SWAP_ADVERT_STEPS = ["Your car", "Photos", "Swap wishes", "Details & tags", "Review"] as const;

export function swapAdvertValue(mode: "open" | "guide", raw: string): number | null {
  if (mode === "open") return null;
  const clean = raw.replace(/[£,\s]/g, "");
  if (!/^\d+$/.test(clean)) throw new Error("Enter a guide value in whole pounds.");
  const value = Number(clean);
  if (!Number.isSafeInteger(value) || value <= 0 || value > 1_000_000) throw new Error("Enter a guide value between £1 and £1,000,000.");
  return value;
}

export function swapValueLabel(price: number | null | undefined): string {
  return price == null ? "Open to swap ideas" : `Guide value £${price.toLocaleString("en-GB")}`;
}

export function swapCarError(make: string, model: string, year: string, mileage: string): string | null {
  if (make.trim().length < 2 || model.trim().length < 1) return "Enter your car’s make and model.";
  if (!/^\d{4}$/.test(year) || Number(year) < 1900 || Number(year) > new Date().getFullYear() + 1) return "Enter a valid car year.";
  if (!/^\d+$/.test(mileage) || !Number.isSafeInteger(Number(mileage)) || Number(mileage) > 2_000_000) return "Enter your car’s mileage.";
  return null;
}
export const SELL_ADVERT_STEPS = ["Your car", "Photos", "Price", "Details", "Review"] as const;

/** Asking price for a car for sale: required, whole pounds. */
export function sellAdvertPrice(raw: string): number {
  const clean = raw.replace(/[£,\s]/g, "");
  if (!/^\d+$/.test(clean)) throw new Error("Enter your asking price in whole pounds.");
  const value = Number(clean);
  if (!Number.isSafeInteger(value) || value <= 0 || value > 10_000_000) throw new Error("Enter an asking price between £1 and £10,000,000.");
  return value;
}

/** Garage cars use a smaller fuel list than adverts. */
export function garageFuelFor(fuel: string | null | undefined): "petrol" | "diesel" | "electric" | "hybrid" | "lpg" | "other" | undefined {
  if (!fuel) return undefined;
  if (fuel === "plug_in_hybrid") return "hybrid";
  return (["petrol", "diesel", "electric", "hybrid", "lpg", "other"] as const).find((f) => f === fuel) ?? "other";
}

/** A friendly garage name for a car typed into an advert, e.g. "2016 Golf". */
export function garageNicknameFor(year: string, model: string): string {
  return [year.trim(), model.trim()].filter(Boolean).join(" ").slice(0, 40) || "My car";
}

const MAKE_NICKNAMES: Record<string, string> = {
  vw: "Volkswagen",
  merc: "Mercedes-Benz",
  mercedesbenz: "Mercedes-Benz",
  chevy: "Chevrolet",
  alfa: "Alfa Romeo",
  rangerover: "Land Rover",
  landrover: "Land Rover",
  beemer: "BMW",
};

/** Turns what someone typed ("vw", "bmw") into the make name the app uses, so
 *  adverts match searches and the car can join the garage. Unknown makes stay as typed. */
export function tidyMake(raw: string, canonical: (value: string) => string | null): string {
  const typed = raw.trim().replace(/\s+/g, " ");
  const key = typed.toLowerCase().replace(/[^a-z0-9]+/g, "");
  return canonical(typed) ?? canonical(MAKE_NICKNAMES[key] ?? "") ?? typed;
}

/**
 * Finds the make and model in what someone pasted ("2015 Ford Fiesta ST-2,
 * £7,250"), so the quick steps start filled in instead of asking again.
 * Only makes the app knows are matched; anything unsure is left blank.
 */
export function guessMakeModel(
  text: string,
  canonical: (value: string) => string | null,
): { make: string; model: string } | null {
  for (const line of text.split(/\r?\n/).slice(0, 3)) {
    const words = line
      .replace(/[,;:|•·()]/g, " ")
      .split(/\s+/)
      .filter(Boolean);
    for (let i = 0; i < words.length; i++) {
      for (const span of [2, 1]) {
        const raw = words.slice(i, i + span).join(" ");
        if (span === 2 && words.length < i + 2) continue;
        const key = raw.toLowerCase().replace(/[^a-z0-9]+/g, "");
        if (!key || /^\d+$/.test(key)) continue;
        const make = canonical(raw) ?? canonical(MAKE_NICKNAMES[key] ?? "");
        if (!make) continue;
        const rest = words.slice(i + span).filter((w) => !/^(19|20)\d\d$/.test(w));
        const first = rest[0];
        if (!first || /^£|\d+k$|^miles?$/i.test(first)) return { make, model: "" };
        const second = rest[1];
        const variant = second && /^[A-Z0-9][A-Za-z0-9-]{1,5}$/.test(second) && /[A-Z0-9]/.test(second.slice(1)) && !/^£|\d+k$/i.test(second);
        return { make, model: (variant ? `${first} ${second}` : first).slice(0, 40) };
      }
    }
  }
  return null;
}
