// Home feed "My Car" / "Same Brand" choices. With nothing picked the feed
// matches every current car in the garage (all their brands or models); a
// member narrows it only by tapping a brand or car here. The car they post as
// never changes this.

export type FilterCar = {
  id: string;
  make: string;
  model?: string | null;
  nickname?: string | null;
};

export type FeedCarChoice = { carId: string; label: string };

const key = (make: string) => make.trim().toLowerCase();

/** One choice per brand (BMW, Volkswagen…), using any car of that brand. */
export function brandChoices(cars: FilterCar[]): FeedCarChoice[] {
  const seen = new Map<string, FeedCarChoice>();
  for (const car of cars) {
    const k = key(car.make ?? "");
    if (!k || seen.has(k)) continue;
    seen.set(k, { carId: car.id, label: car.make.trim() });
  }
  return [...seen.values()].sort((a, b) => a.label.localeCompare(b.label));
}

/** One choice per car, named the way the member knows it. */
export function carChoices(cars: FilterCar[]): FeedCarChoice[] {
  return cars.map((car) => ({
    carId: car.id,
    label: car.nickname?.trim() || `${car.make.trim()} ${car.model?.trim() ?? ""}`.trim(),
  }));
}

/** The car passed to the feed: only an explicit pick, and only on My Car / Same Brand. */
export function feedFilterCarId(
  scope: string,
  pickedCarId: string | null,
  cars: FilterCar[],
): string | null {
  if (scope !== "my_car" && scope !== "same_brand") return null;
  if (!pickedCarId) return null;
  return cars.some((car) => car.id === pickedCarId) ? pickedCarId : null;
}

/** "BMW and Volkswagen" — what the unfiltered Same Brand feed covers. */
export function brandSummary(cars: FilterCar[]): string {
  const names = brandChoices(cars).map((c) => c.label);
  if (names.length <= 1) return names[0] ?? "";
  return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}
