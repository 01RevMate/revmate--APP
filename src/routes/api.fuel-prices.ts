import { createFileRoute } from "@tanstack/react-router";
import { getAllFuelStations } from "@/lib/fuelFeeds";
import { MAX_FUEL_RADIUS_KM, type FuelResponse } from "@/lib/fuelPrices";
import { kmBetween } from "@/lib/evChargers";
import { coarse } from "@/lib/coarseLocation";

// Fuel stations and prices within `km` of a point, nearest first. The app
// sends a point rounded to about 1 km, and it is rounded again here so an
// older app or a hand-made request can't be more precise. This route doesn't
// save the point; it's only used for this search.
export const Route = createFileRoute("/api/fuel-prices")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const url = new URL(request.url);
        // Check the raw input first (plain decimal numbers in range), then round.
        const num = (v: string | null) =>
          v !== null && /^-?\d{1,3}(\.\d{1,12})?$/.test(v.trim()) ? Number(v) : NaN;
        const rawLat = num(url.searchParams.get("lat"));
        const rawLng = num(url.searchParams.get("lng"));
        if (
          !Number.isFinite(rawLat) ||
          !Number.isFinite(rawLng) ||
          Math.abs(rawLat) > 90 ||
          Math.abs(rawLng) > 180
        ) {
          return Response.json({ error: "lat and lng are required" }, { status: 400 });
        }
        const { lat, lng } = coarse({ lat: rawLat, lng: rawLng });
        const rawKm = num(url.searchParams.get("km"));
        const km = Math.min(rawKm > 0 ? rawKm : 8, MAX_FUEL_RADIUS_KM);
        const { stations, feeds } = await getAllFuelStations();
        const nearby = stations
          .map((s) => ({ ...s, km: kmBetween(lat, lng, s.lat, s.lng) }))
          .filter((s) => s.km <= km)
          .sort((a, b) => a.km - b.km)
          .slice(0, 300);
        const body: FuelResponse = { stations: nearby, feeds };
        return Response.json(body, {
          status: stations.length === 0 ? 503 : 200,
          headers: { "Cache-Control": "public, max-age=300" },
        });
      },
    },
  },
});
