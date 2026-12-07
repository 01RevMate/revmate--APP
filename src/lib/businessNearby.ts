/**
 * Convert an opt-in device position to a UK postcode district, not a postcode.
 * Two decimal places are roughly 1.1 km north/south and 0.5–0.7 km east/west
 * across the UK. Never send the original coordinates, nor add them to a URL
 * within RevMate. This reuses the marketplace's existing Postcodes.io provider.
 */
export async function findBusinessSearchDistrict(
  { lat, lng }: { lat: number; lng: number },
  fetchImpl: typeof fetch = fetch,
  signal?: AbortSignal,
): Promise<string> {
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
    throw new Error("Invalid location");
  }
  const params = new URLSearchParams({ lat: lat.toFixed(2), lon: lng.toFixed(2), limit: "1" });
  const request = new AbortController();
  const cancel = () => request.abort();
  if (signal?.aborted) cancel();
  signal?.addEventListener("abort", cancel, { once: true });
  const timeout = setTimeout(cancel, 7000);
  try {
    const response = await fetchImpl(`https://api.postcodes.io/outcodes?${params}`, {
      credentials: "omit",
      referrerPolicy: "no-referrer",
      cache: "no-store",
      redirect: "error",
      signal: request.signal,
    });
    if (!response.ok) throw new Error("Area lookup failed");
    const payload = (await response.json()) as { result?: { outcode?: unknown }[] };
    const district = payload.result?.[0]?.outcode;
    if (typeof district !== "string" || !/^(?:GIR|[A-Z]{1,2}[0-9][0-9A-Z]?)$/.test(district)) {
      throw new Error("No UK postcode district found");
    }
    return district;
  } finally {
    clearTimeout(timeout);
    signal?.removeEventListener("abort", cancel);
  }
}
