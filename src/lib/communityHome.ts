export const COMMUNITY_URL = "/?view=community";
export const COMMUNITY_WRITE_URL = "/?view=community&compose=true";

export function parseHomeSearch(search: Record<string, unknown>): {
  view?: "community";
  compose?: true;
} {
  if (search["view"] !== "community") return {};
  return search["compose"] === true || search["compose"] === "true"
    ? { view: "community", compose: true }
    : { view: "community" };
}
