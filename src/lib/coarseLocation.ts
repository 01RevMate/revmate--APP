// Rounds a point to 2 decimal places (about 1 km: ~1.1 km north–south,
// ~0.7 km east–west in the UK) before it leaves the phone. Every request that
// sends "my location" anywhere must use this (docs/LOCATION_PRIVACY.md).
// No imports, so server routes can use it too.

export function coarse({ lat, lng }: { lat: number; lng: number }): { lat: number; lng: number } {
  return { lat: Math.round(lat * 100) / 100, lng: Math.round(lng * 100) / 100 };
}
