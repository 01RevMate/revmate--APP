export const COMMUNITY_URL = "/?view=community";
export const COMMUNITY_WRITE_URL = "/?view=community&compose=true";

export function parseHomeSearch(search: Record<string, unknown>): {
  view?: "community";
  compose?: true;
  tag?: string;
} {
  if (search["view"] !== "community") return {};
  if (!(search["compose"] === true || search["compose"] === "true")) return { view: "community" };
  // From a challenge link (/c/stancesunday): the post box starts with the hashtag.
  const tag = typeof search["tag"] === "string" ? search["tag"].toLowerCase() : "";
  return /^[a-z][a-z0-9_]{1,39}$/.test(tag)
    ? { view: "community", compose: true, tag }
    : { view: "community", compose: true };
}
