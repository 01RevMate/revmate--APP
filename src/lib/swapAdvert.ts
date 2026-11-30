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