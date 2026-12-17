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
