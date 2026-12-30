import catalog from "./business-service-catalog.json";

export const BUSINESS_SERVICES = catalog;
export const MAX_BUSINESS_SERVICES = 30;

export function normaliseService(value: string): string {
  return value.trim().replace(/\s+/g, " ").toLowerCase();
}

/** Preserve entered labels; only recognised exact service names qualify for automatic matching. */
export function parseBusinessServices(value: string): string[] {
  const seen = new Set<string>();
  return value
    .split(",")
    .map((s) => s.trim())
    .filter((s) => {
      const key = normaliseService(s);
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
}

const byName = new Map(
  BUSINESS_SERVICES.flatMap((s) =>
    [s.label, ...s.aliases].map((name) => [normaliseService(name), s] as const),
  ),
);

export function serviceCategories(services: readonly string[] | null | undefined): string[] {
  return [
    ...new Set(
      (services ?? []).flatMap((name) => byName.get(normaliseService(name))?.categories ?? []),
    ),
  ];
}

export function matchingDeclaredServices(
  services: readonly string[] | null | undefined,
  categories: readonly string[],
  system?: string,
): string[] {
  return (services ?? []).filter((name) => {
    const entry = byName.get(normaliseService(name));
    return (
      entry &&
      entry.categories.some((c) => categories.includes(c)) &&
      (!system ||
        entry.systems.includes(system) ||
        (entry.systems.includes("recovery") && categories.includes("recovery")))
    );
  });
}

export function suggestServices(
  category: string,
  search: string,
  additional: readonly string[] = [],
): string[] {
  const q = normaliseService(search);
  const sorted = [...BUSINESS_SERVICES].sort(
    (a, b) => Number(b.categories.includes(category)) - Number(a.categories.includes(category)),
  );
  const catalog = (
    q
      ? sorted.filter((s) =>
          [s.label, ...s.aliases].some((name) => normaliseService(name).includes(q)),
        )
      : sorted
  ).map((s) => s.label);
  const previous = additional.filter((s) => !q || normaliseService(s).includes(q));
  return parseBusinessServices([...previous, ...catalog].join(", ")).slice(0, q ? 12 : 8);
}
