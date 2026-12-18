// Server-only: talks to Open Charge Map with the private OCM_KEY secret.
type Box = { south: number; west: number; north: number; east: number };

/** Raw Open Charge Map results (a JSON array, as text) for a UK map box. */
export async function fetchOcmJson(bounds: Box): Promise<string> {
  const key = process.env["OCM_KEY"];
  if (!key) throw new Error("Open Charge Map is not set up");
  const params = new URLSearchParams({
    output: "json",
    countrycode: "GB",
    maxresults: "500",
    compact: "false",
    verbose: "false",
    boundingbox: `(${bounds.north},${bounds.west}),(${bounds.south},${bounds.east})`,
  });
  const res = await fetch(`https://api.openchargemap.io/v3/poi/?${params}`, {
    headers: { "X-API-Key": key },
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) {
    console.error("Open Charge Map lookup failed", res.status);
    throw new Error("Charger lookup failed");
  }
  const body: unknown = await res.json();
  return JSON.stringify(Array.isArray(body) ? body : []);
}
