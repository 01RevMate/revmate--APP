import { useEffect, useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  AlertTriangle,
  Fuel,
  List,
  Loader2,
  LocateFixed,
  Map as MapIcon,
  Search,
  TrendingDown,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { describeLocationError, getMyLocation } from "@/lib/geolocation";
import { PointMap } from "@/components/PointMap";
import { DirectionsButton } from "@/components/DirectionsButton";
import {
  FUEL_TYPES,
  fetchFuelPrices,
  formatPence,
  isStale,
  priceAge,
  type FuelStation,
  type FuelType,
} from "@/lib/fuelPrices";
import { chargerDistance } from "@/lib/evChargers";
import { lookupDistrict } from "@/lib/marketDeals";
import { postcodeDistrict } from "@/lib/businesses";
import { geocodeAddress } from "@/lib/engagement";
import { useMyPlace } from "@/lib/myArea";
import type { LatLngTuple } from "@/lib/leaflet";
import { DealsStrip } from "@/components/DealsStrip";

export const Route = createFileRoute("/fuel-prices")({
  head: () => ({
    meta: [
      { title: "Cheapest petrol & diesel near you — live UK fuel prices | RevMate" },
      {
        name: "description",
        content:
          "Compare today's petrol and diesel prices at fuel stations near you: unleaded, diesel, super unleaded and premium diesel, cheapest first, with directions.",
      },
      { property: "og:title", content: "Fuel prices near you — RevMate" },
      {
        property: "og:description",
        content:
          "Live petrol and diesel prices at UK forecourts near you, cheapest first, with directions. Free.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { property: "og:image", content: "https://revmate.co.uk/og-fuel.png" },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { name: "twitter:image", content: "https://revmate.co.uk/og-fuel.png" },
    ],
  }),
  component: FuelPricesPage,
});

type Origin = { lat: number; lng: number; label: string };
type Station = FuelStation & { km: number };
const RADII_KM = [8, 25];
const FUEL_KEY = "revmate:fuelType";
const TANK_LITRES = 50;

function FuelPricesPage() {
  const myPlace = useMyPlace();
  const [fuel, setFuel] = useState<FuelType>("E10");
  const [sort, setSort] = useState<"price" | "distance">("price");
  const [mode, setMode] = useState<"list" | "map">("list");
  const [origin, setOrigin] = useState<Origin | null>(null);
  const [radiusKm, setRadiusKm] = useState(RADII_KM[0]!);
  const [me, setMe] = useState<{ lat: number; lng: number } | null>(null);
  const [locating, setLocating] = useState(false);
  const [search, setSearch] = useState("");
  const [searching, setSearching] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [flyTo, setFlyTo] = useState<{ center: LatLngTuple; zoom: number; key: number } | null>(
    null,
  );

  // Remember the fuel you buy on this phone.
  useEffect(() => {
    try {
      const saved = localStorage.getItem(FUEL_KEY);
      if (saved && FUEL_TYPES.some((f) => f.key === saved)) setFuel(saved as FuelType);
    } catch {
      // Storage blocked: just default to unleaded.
    }
  }, []);
  function pickFuel(next: FuelType) {
    setFuel(next);
    try {
      localStorage.setItem(FUEL_KEY, next);
    } catch {
      // Not saved; fine for this visit.
    }
  }

  function goTo(next: Origin) {
    setOrigin(next);
    setRadiusKm(RADII_KM[0]!);
    setSelectedId(null);
    setFlyTo({ center: [next.lat, next.lng], zoom: 13, key: Date.now() });
  }

  function locate(quiet = false) {
    setLocating(true);
    getMyLocation()
      .then((here) => {
        setMe(here);
        goTo({ ...here, label: "you" });
      })
      .catch((err: unknown) => {
        if (quiet) return;
        const problem = describeLocationError(err);
        toast.error(problem.title, { description: problem.help, duration: 10000 });
      })
      .finally(() => setLocating(false));
  }

  useEffect(() => {
    let cancelled = false;
    void navigator.permissions
      ?.query({ name: "geolocation" as PermissionName })
      .then((status) => {
        if (!cancelled && status.state === "granted") locate(true);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (myPlace && !origin && !locating) {
      goTo({ lat: myPlace.lat, lng: myPlace.lng, label: myPlace.district });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [myPlace]);

  const { data, isFetching, error, refetch } = useQuery({
    queryKey: ["fuel-prices", origin && [origin.lat.toFixed(2), origin.lng.toFixed(2)], radiusKm],
    queryFn: ({ signal }) => fetchFuelPrices(origin!.lat, origin!.lng, radiusKm, signal),
    enabled: !!origin,
    staleTime: 10 * 60 * 1000,
    placeholderData: keepPreviousData,
    retry: 1,
  });

  const stations = useMemo(() => {
    const withFuel = (data?.stations ?? []).filter((s) => s.prices[fuel] !== undefined);
    return [...withFuel].sort((a, b) =>
      sort === "price" ? a.prices[fuel]! - b.prices[fuel]! || a.km - b.km : a.km - b.km,
    );
  }, [data, fuel, sort]);

  const prices = stations.map((s) => s.prices[fuel]!).sort((a, b) => a - b);
  const cheapest = prices[0];
  const average = prices.length ? prices.reduce((t, p) => t + p, 0) / prices.length : null;
  const cheapestStation = stations.find((s) => s.prices[fuel] === cheapest) ?? null;
  // Green for the cheapest third, amber, then red.
  const band = (p: number) => {
    if (prices.length < 3) return "#16a34a";
    const i = prices.indexOf(p) / (prices.length - 1);
    return i <= 1 / 3 ? "#16a34a" : i <= 2 / 3 ? "#d97706" : "#dc2626";
  };
  const fuelLabel = FUEL_TYPES.find((f) => f.key === fuel)!;
  const selected = stations.find((s) => s.id === selectedId) ?? null;
  const workingFeeds = data?.feeds.filter((f) => f.ok).length ?? 0;

  async function runSearch(e: React.FormEvent) {
    e.preventDefault();
    const q = search.trim();
    if (!q) return;
    setSearching(true);
    try {
      let spot: { lat: number; lng: number } | null = null;
      if (postcodeDistrict(q)) spot = await lookupDistrict(q).catch(() => null);
      spot ??= await geocodeAddress(q);
      if (!spot) {
        toast.error(`We couldn't find "${q}". Try a postcode or town name.`);
        return;
      }
      goTo({ ...spot, label: q });
    } finally {
      setSearching(false);
    }
  }

  function showOnMap(s: Station) {
    setSelectedId(s.id);
    setFlyTo({ center: [s.lat, s.lng], zoom: 15, key: Date.now() });
    setMode("map");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <main className="mx-auto max-w-3xl px-3 py-4 sm:px-4">
      {/* Wraps: on narrow phones or big text the tabs drop under the title. */}
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <h1 className="flex min-w-0 items-center gap-2 text-xl font-bold tracking-tight sm:text-2xl">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-[#ff9500] text-white">
            <Fuel className="size-5" />
          </span>
          Fuel prices
        </h1>
        <div
          role="tablist"
          aria-label="View"
          className="grid grid-cols-2 rounded-full bg-muted p-1"
        >
          {(
            [
              ["list", "List", List],
              ["map", "Map", MapIcon],
            ] as const
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={mode === id}
              onClick={() => setMode(id)}
              className={`flex min-h-8 items-center justify-center gap-1 rounded-full px-3 text-sm font-semibold ${
                mode === id ? "bg-background shadow-sm" : "text-muted-foreground"
              }`}
            >
              <Icon className="size-4" />
              {label}
            </button>
          ))}
        </div>
      </div>

      <form onSubmit={runSearch} className="mt-3 flex gap-2">
        <label className="flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded-full border border-input bg-background px-4">
          <Search className="size-4 shrink-0 text-muted-foreground" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Postcode or town"
            enterKeyHint="search"
            className="h-8 min-h-8 min-w-0 flex-1 bg-transparent text-sm leading-8 outline-none"
          />
          {searching && <Loader2 className="size-4 animate-spin text-muted-foreground" />}
        </label>
        <button
          type="button"
          onClick={() => locate()}
          disabled={locating}
          className="flex min-h-11 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground disabled:opacity-60"
        >
          {locating ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <LocateFixed className="size-4" />
          )}
          Near me
        </button>
      </form>

      <div className="filter-scroll -mx-3 -mt-1 -mb-3 flex gap-2 overflow-x-auto px-3 py-4 [&::-webkit-scrollbar]:hidden">
        {FUEL_TYPES.map((f) => (
          <button
            key={f.key}
            type="button"
            aria-pressed={fuel === f.key}
            onClick={() => pickFuel(f.key)}
            className={`flex min-h-9 shrink-0 items-center rounded-full px-3.5 text-sm font-semibold ${
              fuel === f.key ? "bg-foreground text-background" : "bg-muted text-foreground"
            }`}
          >
            {f.short}
          </button>
        ))}
      </div>

      {!origin && (
        <section className="mt-4 flex flex-col items-center rounded-3xl bg-card p-6 text-center shadow-sm ring-1 ring-border">
          <span className="flex size-14 items-center justify-center rounded-2xl bg-[#ff9500] text-white">
            <Fuel className="size-7" />
          </span>
          <h2 className="mt-3 text-lg font-bold">Find the cheapest fuel near you</h2>
          <p className="mt-1 max-w-xs text-sm text-muted-foreground">
            Use your location or search a postcode or town to compare today's pump prices.
          </p>
          <button
            type="button"
            onClick={() => locate()}
            disabled={locating}
            className="mt-4 flex min-h-11 items-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground disabled:opacity-60"
          >
            {locating ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <LocateFixed className="size-4" />
            )}
            Use my location
          </button>
          <p className="mt-3 max-w-xs text-xs text-muted-foreground">
            Only a point rounded to about 1 km is sent to find stations. It's never saved.
          </p>
        </section>
      )}

      {mode === "list" &&
        origin &&
        cheapestStation &&
        cheapest !== undefined &&
        average !== null && (
          <button
            type="button"
            onClick={() => setSelectedId(cheapestStation.id)}
            className="mt-3 flex w-full items-center gap-3 rounded-3xl bg-gradient-to-br from-emerald-600 to-emerald-700 p-4 text-left text-white shadow-sm"
          >
            <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-white/15">
              <TrendingDown className="size-6" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-xs font-semibold uppercase tracking-wide text-white/80">
                Cheapest {fuelLabel.short.toLowerCase()} near {origin.label}
              </span>
              <span className="block text-2xl font-extrabold tabular-nums">
                {formatPence(cheapest)}
              </span>
              <span className="block truncate text-sm text-white/90">
                {cheapestStation.brand} · {cheapestStation.address} ·{" "}
                {chargerDistance(cheapestStation.km)}
              </span>
              {average - cheapest >= 1 && (
                <span className="mt-1 block text-xs font-semibold text-white/90">
                  About £{(((average - cheapest) * TANK_LITRES) / 100).toFixed(2)} less than average
                  on a {TANK_LITRES}-litre fill
                </span>
              )}
            </span>
          </button>
        )}

      {mode === "list" && origin && (
        <div className="mt-3 flex items-center justify-between gap-2 px-1">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            {stations.length} station{stations.length === 1 ? "" : "s"} within{" "}
            {Math.round(radiusKm / 1.609)} miles
          </p>
          <div className="grid grid-cols-2 rounded-full bg-muted p-0.5 text-xs font-semibold">
            {(
              [
                ["price", "Cheapest"],
                ["distance", "Nearest"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                aria-pressed={sort === id}
                onClick={() => setSort(id)}
                className={`rounded-full px-3 py-1.5 ${sort === id ? "bg-background shadow-sm" : "text-muted-foreground"}`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      )}

      {mode === "map" && (
        <div className="mt-3">
          <PointMap
            ariaLabel="Map of fuel stations and prices"
            points={stations.map((s) => ({
              id: s.id,
              lat: s.lat,
              lng: s.lng,
              colour: band(s.prices[fuel]!),
              label: s.prices[fuel]!.toFixed(1),
            }))}
            selectedId={selectedId}
            onSelect={setSelectedId}
            onViewChange={() => undefined}
            start={
              selected
                ? { center: [selected.lat, selected.lng], zoom: 15 }
                : origin
                  ? { center: [origin.lat, origin.lng], zoom: 13 }
                  : { center: [54.2, -2.6], zoom: 6 }
            }
            flyTo={flyTo}
            me={me}
            fitKey={
              selectedId || !data || !origin
                ? null
                : `${origin.lat},${origin.lng}|${radiusKm}|${fuel}|${stations.length}`
            }
          />
          {selected && (
            <StationCard
              station={selected}
              fuel={fuel}
              colour={band(selected.prices[fuel]!)}
              onClose={() => setSelectedId(null)}
            />
          )}
        </div>
      )}

      {origin && isFetching && stations.length === 0 && (
        <div className="mt-6 flex items-center justify-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" /> Checking prices near {origin.label}…
        </div>
      )}

      {error && (
        <div className="mt-3 flex items-center justify-between gap-3 rounded-2xl bg-destructive/10 p-3 text-sm text-destructive">
          Fuel prices are busy right now.
          <button
            type="button"
            onClick={() => void refetch()}
            className="rounded-full bg-background px-3 py-1 text-xs font-semibold text-foreground"
          >
            Try again
          </button>
        </div>
      )}

      {mode === "list" && stations.length > 0 && (
        <ul className="mt-2 space-y-2">
          {stations.slice(0, 60).map((s) =>
            s.id === selectedId ? (
              <li key={s.id}>
                <StationCard
                  station={s}
                  fuel={fuel}
                  colour={band(s.prices[fuel]!)}
                  onClose={() => setSelectedId(null)}
                  onShowOnMap={() => showOnMap(s)}
                />
              </li>
            ) : (
              <li key={s.id}>
                <div className="flex items-center gap-2 rounded-2xl bg-card p-3 shadow-sm ring-1 ring-border">
                  <button
                    type="button"
                    onClick={() => setSelectedId(s.id)}
                    className="flex min-w-0 flex-1 items-center gap-3 text-left"
                  >
                    <span
                      className="flex h-12 w-[4.5rem] shrink-0 flex-col items-center justify-center rounded-xl text-white"
                      style={{ background: band(s.prices[fuel]!) }}
                    >
                      <span className="text-lg font-extrabold leading-none tabular-nums">
                        {s.prices[fuel]!.toFixed(1)}
                      </span>
                      <span className="text-[10px] font-semibold opacity-90">pence/litre</span>
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[15px] font-semibold">{s.brand}</span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {s.address}
                      </span>
                      <span
                        className={`block text-[11px] ${isStale(s.updated) ? "text-amber-600" : "text-muted-foreground"}`}
                      >
                        {priceAge(s.updated) ? `Updated ${priceAge(s.updated)}` : null}
                      </span>
                    </span>
                  </button>
                  <div className="flex shrink-0 flex-col items-end gap-1.5">
                    <span className="text-sm font-bold tabular-nums">{chargerDistance(s.km)}</span>
                    <DirectionsButton
                      variant="icon"
                      lat={s.lat}
                      lng={s.lng}
                      name={`${s.brand}, ${s.address}`}
                    />
                  </div>
                </div>
              </li>
            ),
          )}
        </ul>
      )}

      {origin && data && !isFetching && stations.length === 0 && (
        <div className="mt-4 rounded-2xl bg-muted/60 p-4 text-center text-sm text-muted-foreground">
          No {fuelLabel.short.toLowerCase()} prices found near {origin.label}.
          {radiusKm < RADII_KM[RADII_KM.length - 1]! && (
            <button
              type="button"
              onClick={() => setRadiusKm(RADII_KM[RADII_KM.length - 1]!)}
              className="mx-auto mt-3 block rounded-full bg-background px-4 py-2 text-sm font-semibold text-foreground"
            >
              Search wider (15 miles)
            </button>
          )}
        </div>
      )}

      {origin &&
        stations.length > 0 &&
        stations.length < 5 &&
        radiusKm < RADII_KM[RADII_KM.length - 1]! && (
          <button
            type="button"
            onClick={() => setRadiusKm(RADII_KM[RADII_KM.length - 1]!)}
            className="mt-2 w-full rounded-full bg-muted py-2.5 text-sm font-semibold"
          >
            Search wider (15 miles)
          </button>
        )}

      <p className="mt-4 px-1 text-xs text-muted-foreground">
        Prices come from the open data fuel retailers publish
        {workingFeeds
          ? ` (${workingFeeds} retailer${workingFeeds === 1 ? "" : "s"} right now)`
          : ""}
        , mostly supermarkets and big brands. Check the price at the pump; distances are as the crow
        flies.
      </p>
      <div className="mt-6">
        <DealsStrip placement="fuel" title="Save on motoring" />
      </div>
    </main>
  );
}

function StationCard({
  station: s,
  fuel,
  colour,
  onClose,
  onShowOnMap,
}: {
  station: Station;
  fuel: FuelType;
  colour: string;
  onClose: () => void;
  onShowOnMap?: () => void;
}) {
  return (
    <section className="mt-3 rounded-3xl bg-card p-4 shadow-sm ring-1 ring-border first:mt-0">
      <div className="flex items-start gap-3">
        <span
          className="flex h-12 w-[4.5rem] shrink-0 flex-col items-center justify-center rounded-xl text-white"
          style={{ background: colour }}
        >
          <span className="text-lg font-extrabold leading-none tabular-nums">
            {s.prices[fuel]!.toFixed(1)}
          </span>
          <span className="text-[10px] font-semibold opacity-90">pence/litre</span>
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-lg font-bold leading-tight">{s.brand}</h2>
          <p className="text-sm text-muted-foreground">
            {[s.address, s.postcode].filter(Boolean).join(", ")} · {chargerDistance(s.km)}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="rounded-full p-1.5 text-muted-foreground hover:bg-accent"
        >
          <X className="size-5" />
        </button>
      </div>

      <ul className="mt-3 grid grid-cols-2 gap-2">
        {FUEL_TYPES.map((f) => (
          <li
            key={f.key}
            className={`rounded-2xl px-3 py-2 ${f.key === fuel ? "bg-primary/10 ring-1 ring-primary/30" : "bg-muted/60"}`}
          >
            <p className="text-xs text-muted-foreground">{f.label}</p>
            <p className="text-lg font-bold tabular-nums">
              {s.prices[f.key] !== undefined ? formatPence(s.prices[f.key]!) : "—"}
            </p>
          </li>
        ))}
      </ul>

      {s.updated && (
        <p
          className={`mt-2 flex items-center gap-1.5 text-xs ${isStale(s.updated) ? "text-amber-600" : "text-muted-foreground"}`}
        >
          {isStale(s.updated) && <AlertTriangle className="size-3.5" />}
          Prices updated {priceAge(s.updated)}
          {isStale(s.updated) && " — may have changed"}
        </p>
      )}

      <div className="mt-4 space-y-2">
        <DirectionsButton lat={s.lat} lng={s.lng} name={`${s.brand}, ${s.address}`} />
        {onShowOnMap && (
          <button
            type="button"
            onClick={onShowOnMap}
            className="flex min-h-11 w-full items-center justify-center gap-2 rounded-2xl bg-muted text-sm font-semibold"
          >
            <MapIcon className="size-4" /> Show on map
          </button>
        )}
      </div>
    </section>
  );
}
