// The Buy & Sell page's URL filters, so shared links keep them after a refresh:
//   /marketplace?type=car&swaps=true  cars open to swaps
//   /marketplace?type=car&sale=true   cars you can buy (For sale, Sale or swap)
//   /marketplace?type=part            parts
//   /marketplace?breaking=true        cars being broken for parts
// Unknown values are dropped; swaps and sale never mix (swaps wins).

export type MarketTab = "car" | "part";
export type MarketUrlSearch = { type?: MarketTab; swaps?: true; sale?: true; breaking?: true };

const yes = (v: unknown) => v === true || v === "true";

export function parseMarketSearch(search: Record<string, unknown>): MarketUrlSearch {
  if (yes(search["breaking"])) return { type: "car", breaking: true };
  if (yes(search["swaps"])) return { type: "car", swaps: true };
  if (yes(search["sale"])) return { type: "car", sale: true };
  return search["type"] === "car" || search["type"] === "part" ? { type: search["type"] } : {};
}
