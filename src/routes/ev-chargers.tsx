import { useEffect, useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { CommunityChargerCard } from "@/components/CommunityChargerCard";
import {
  ChevronRight,
  Home,
  Clock,
  EvCharger,
  Flag,
  List,
  Loader2,
  LocateFixed,
  ArrowRight,
  Map as MapIcon,
  MessageCircle,
  PlugZap,
  Search,
  X,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { describeLocationError, getMyLocation } from "@/lib/geolocation";
import { PointMap, type MapView } from "@/components/PointMap";
import { CreatePostModal } from "@/components/CreatePostModal";
import { DirectionsButton } from "@/components/DirectionsButton";
import { useAuth } from "@/hooks/useAuth";
import { useAuthModal } from "@/hooks/useAuthModal";
import {
  CONNECTOR_FILTERS,
  MIN_CHARGER_ZOOM,
  OCM_ENABLED,
  SPEED_FILTERS,
  SPEED_INFO,
  boundsAround,
  chargerDistance,
  fetchChargers,
  kmBetween,
  matchesFilters,
  roundBounds,
  type Charger,
  type ChargerFilters,
  type ConnectorKey,
} from "@/lib/evChargers";
import { lookupDistrict } from "@/lib/marketDeals";
import { postcodeDistrict } from "@/lib/businesses";
import { geocodeAddress } from "@/lib/engagement";
import { useMyPlace } from "@/lib/myArea";
import type { LatLngTuple } from "@/lib/leaflet";
import { DealsStrip } from "@/components/DealsStrip";
import { ChargerReportPanel } from "@/components/ChargerReportPanel";
import {
  statusLine,
  useChargerReportsFeature,
  useChargerStatuses,
  type ChargerStatus,
} from "@/lib/chargerReports";

export const Route = createFileRoute("/ev-chargers")({
  head: () => ({
    meta: [
      { title: "EV charger map — find charging points near you | RevMate" },
      {
        name: "description",
        content:
          "Free map of public EV charging points across the UK: rapid and ultra-rapid chargers, plug types (Type 2, CCS, CHAdeMO, Tesla), speeds, costs and directions.",
      },
      { property: "og:title", content: "EV charger map — RevMate" },
      {
        property: "og:description",
        content:
          "Find public EV charging points across the UK. Search nearby rapid and ultra-rapid chargers, compare connectors and charging speeds, and get directions with RevMate.",
      },
      { property: "og:url", content: "https://revmate.co.uk/ev-chargers" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { property: "og:image", content: "https://revmate.co.uk/og-ev.png" },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { name: "twitter:image", content: "https://revmate.co.uk/og-ev.png" },
    ],
    links: [{ rel: "canonical", href: "https://revmate.co.uk/ev-chargers" }],
  }),
  component: EvChargersPage,
});

const UK: { center: LatLngTuple; zoom: number } = { center: [54.2, -2.6], zoom: 6 };
const LIST_STEP = 30;

type Origin = { lat: number; lng: number; label: string };
type Mode = "list" | "map";
const RADII_KM = [8, 25];

function EvChargersPage() {
  const myPlace = useMyPlace();
  const [mode, setMode] = useState<Mode>("list");
  const [origin, setOrigin] = useState<Origin | null>(null);
  const [radiusKm, setRadiusKm] = useState(RADII_KM[0]!);
  const [view, setView] = useState<MapView | null>(null);
  const [filters, setFilters] = useState<ChargerFilters>({
    minKw: 0,
    connectors: [],
    freeOnly: false,
  });
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [me, setMe] = useState<{ lat: number; lng: number } | null>(null);
  const [locating, setLocating] = useState(false);
  const [search, setSearch] = useState("");
  const [searching, setSearching] = useState(false);
  const [flyTo, setFlyTo] = useState<{ center: LatLngTuple; zoom: number; key: number } | null>(
    null,
  );
  const [shown, setShown] = useState(LIST_STEP);
  const { user } = useAuth();
  const { open: openAuthModal } = useAuthModal();
  const [askAbout, setAskAbout] = useState<Charger | null>(null);

  function ask(c: Charger) {
    if (!user) {
      openAuthModal("Create a free account to ask other drivers about a charger.");
      return;
    }
    setAskAbout(c);
  }

  function goTo(next: Origin, zoom = 13) {
    setOrigin(next);
    setRadiusKm(RADII_KM[0]!);
    setSelectedId(null);
    setShown(LIST_STEP);
    setFlyTo({ center: [next.lat, next.lng], zoom, key: Date.now() });
  }

  function locate(quiet = false) {
    setLocating(true);
    getMyLocation()
      .then((here) => {
        setMe(here);
        goTo({ ...here, label: "you" }, 14);
      })
      .catch((err: unknown) => {
        if (quiet) return;
        const problem = describeLocationError(err);
        toast.error(problem.title, { description: problem.help, duration: 10000 });
      })
      .finally(() => setLocating(false));
  }

  // If you've already let RevMate use your location, find chargers straight
  // away; otherwise start on your area (a postcode district) if you've set one.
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

  const zoomedIn = (view?.zoom ?? 0) >= MIN_CHARGER_ZOOM;
  const area =
    mode === "list"
      ? origin
        ? boundsAround(origin.lat, origin.lng, radiusKm)
        : null
      : view && zoomedIn
        ? roundBounds(view.bounds)
        : null;
  const {
    data: chargers,
    isFetching,
    error,
    refetch,
  } = useQuery({
    queryKey: ["ev-chargers", area],
    queryFn: ({ signal }) => fetchChargers(area!, signal),
    enabled: !!area,
    staleTime: 10 * 60 * 1000,
    placeholderData: keepPreviousData,
    retry: 1,
  });

  const from = mode === "list" ? origin : (me ?? view?.center ?? origin);
  const visible = useMemo(() => {
    if (!chargers || !area) return [];
    const inView = (c: Charger) =>
      mode === "list"
        ? true
        : !!view &&
          c.lat >= view.bounds.south &&
          c.lat <= view.bounds.north &&
          c.lng >= view.bounds.west &&
          c.lng <= view.bounds.east;
    return chargers
      .filter((c) => inView(c) && matchesFilters(c, filters))
      .map((c) => ({ c, km: from ? kmBetween(from.lat, from.lng, c.lat, c.lng) : 0 }))
      .filter((v) => mode === "map" || v.km <= radiusKm)
      .sort((a, b) => a.km - b.km);
  }, [chargers, area, mode, view, filters, from, radiusKm]);
  const selected = visible.find((v) => v.c.id === selectedId) ?? null;
  // What RevMate drivers said about the chargers on screen (anonymous check-ins, 0092).
  const reportsOn = useChargerReportsFeature();
  const { data: statuses } = useChargerStatuses(
    visible.slice(0, 200).map((v) => v.c.id),
    reportsOn,
  );
  const loading = isFetching && (!chargers || visible.length === 0);

  async function runSearch(e: React.FormEvent) {
    e.preventDefault();
    const q = search.trim();
    if (!q) return;
    setSearching(true);
    try {
      let spot: { lat: number; lng: number } | null = null;
      if (postcodeDistrict(q)) {
        spot = await lookupDistrict(q).catch(() => null);
      }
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

  function showOnMap(c: Charger) {
    setSelectedId(c.id);
    setFlyTo({ center: [c.lat, c.lng], zoom: 15, key: Date.now() });
    setMode("map");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const toggleConnector = (key: ConnectorKey) =>
    setFilters((f) => ({
      ...f,
      connectors: f.connectors.includes(key)
        ? f.connectors.filter((k) => k !== key)
        : [...f.connectors, key],
    }));
  const filtered = filters.minKw > 0 || filters.connectors.length > 0 || filters.freeOnly;
  const mapStart: { center: LatLngTuple; zoom: number } = selected
    ? { center: [selected.c.lat, selected.c.lng], zoom: 15 }
    : origin
      ? { center: [origin.lat, origin.lng], zoom: 13 }
      : UK;

  return (
    <main className="mx-auto max-w-3xl px-3 py-4 sm:px-4">
      {/* Wraps: on narrow phones or big text the List/Map tabs drop under the title. */}
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <h1 className="flex min-w-0 items-center gap-2 text-xl font-bold tracking-tight sm:text-2xl">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-[#34c759] text-white">
            <PlugZap className="size-5" />
          </span>
          EV chargers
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
      <Link
        to="/ev-help"
        className="mt-2 flex min-h-10 items-center justify-between gap-2 rounded-2xl bg-muted/70 px-3 text-sm font-semibold hover:bg-accent"
      >
        <span>Charger not working, card reader down or car problem?</span>
        <ChevronRight className="size-4 shrink-0" aria-hidden />
      </Link>

      <form onSubmit={runSearch} className="mt-3 flex gap-2">
        <label className="flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded-full border border-input bg-background px-4">
          <Search className="size-4 shrink-0 text-muted-foreground" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Postcode or town"
            aria-label="Postcode or town"
            enterKeyHint="search"
            className="h-8 min-h-8 min-w-0 flex-1 bg-transparent text-sm leading-8 outline-none"
          />
          {searching ? (
            <Loader2 className="size-4 animate-spin text-muted-foreground" />
          ) : (
            search.trim() && (
              // A visible Search button, as well as the keyboard's Search key.
              <button
                type="submit"
                aria-label="Search"
                className="-mr-2 flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground"
              >
                <ArrowRight className="size-4" />
              </button>
            )
          )}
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

      <Link
        to="/ev-chargers/home"
        className="mt-3 flex items-center gap-3 rounded-2xl border border-border bg-card px-3.5 py-2.5 active:scale-[0.99]"
      >
        <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-muted">
          <Home className="size-4" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold">Want a charger at home?</span>
          <span className="block truncate text-xs text-muted-foreground">
            Compare home chargers and see what drivers think
          </span>
        </span>
        <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
      </Link>

      <CommunityChargerCard compact className="mt-2" />

      <div className="filter-scroll -mx-3 -mt-1 -mb-3 flex gap-2 overflow-x-auto px-3 py-4 [&::-webkit-scrollbar]:hidden">
        {SPEED_FILTERS.map((sp) => (
          <Chip
            key={sp.min}
            active={filters.minKw === sp.min}
            onClick={() => setFilters((f) => ({ ...f, minKw: sp.min }))}
          >
            {sp.min > 0 && <Zap className="size-3.5" />}
            {sp.label}
          </Chip>
        ))}
        <span className="w-px shrink-0 bg-border" />
        {CONNECTOR_FILTERS.map((c) => (
          <Chip
            key={c.key}
            active={filters.connectors.includes(c.key)}
            onClick={() => toggleConnector(c.key)}
          >
            {c.label}
          </Chip>
        ))}
        <Chip
          active={filters.freeOnly}
          onClick={() => setFilters((f) => ({ ...f, freeOnly: !f.freeOnly }))}
        >
          Free
        </Chip>
      </div>

      {mode === "map" && (
        <>
          <div className="relative mt-3">
            <PointMap
              ariaLabel="Map of EV chargers"
              points={visible.map(({ c }) => ({
                id: c.id,
                lat: c.lat,
                lng: c.lng,
                colour: SPEED_INFO[c.speed].colour,
                icon: "charger" as const,
              }))}
              selectedId={selectedId}
              onSelect={(id) => setSelectedId(id)}
              onViewChange={(next) => {
                setView(next);
                setShown(LIST_STEP);
              }}
              start={mapStart}
              flyTo={flyTo}
              me={me}
            />
            <div className="pointer-events-none absolute inset-x-0 top-3 z-10 flex justify-center px-14">
              <span className="rounded-full bg-background/95 px-3 py-1.5 text-xs font-semibold shadow">
                {!zoomedIn ? (
                  "Zoom in or search a town to see chargers"
                ) : isFetching ? (
                  <span className="flex items-center gap-1.5">
                    <Loader2 className="size-3.5 animate-spin" /> Finding chargers…
                  </span>
                ) : error ? (
                  "Couldn't load chargers"
                ) : (
                  `${visible.length} charger${visible.length === 1 ? "" : "s"} here`
                )}
              </span>
            </div>
            <Legend />
          </div>
          {selected && (
            <ChargerCard
              charger={selected.c}
              status={statuses?.get(selected.c.id)}
              reportsOn={reportsOn}
              km={from ? selected.km : null}
              onClose={() => setSelectedId(null)}
              onAsk={() => ask(selected.c)}
            />
          )}
        </>
      )}

      {error && !!area && (
        <div className="mt-3 flex items-center justify-between gap-3 rounded-2xl bg-destructive/10 p-3 text-sm text-destructive">
          The charger lookup is busy right now.
          <button
            type="button"
            onClick={() => void refetch()}
            className="rounded-full bg-background px-3 py-1 text-xs font-semibold text-foreground"
          >
            Try again
          </button>
        </div>
      )}

      {mode === "list" && !origin && (
        <section className="mt-4 flex flex-col items-center rounded-3xl bg-card p-6 text-center shadow-sm ring-1 ring-border">
          <span className="flex size-14 items-center justify-center rounded-2xl bg-[#34c759] text-white">
            <PlugZap className="size-7" />
          </span>
          <h2 className="mt-3 text-lg font-bold">Find chargers near you</h2>
          <p className="mt-1 max-w-xs text-sm text-muted-foreground">
            Use your location or search a postcode or town to see the nearest chargers, closest
            first.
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
            Your exact position is never saved.
          </p>
        </section>
      )}

      {mode === "list" && origin && loading && (
        <div className="mt-6 flex items-center justify-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" /> Finding chargers near {origin.label}…
        </div>
      )}

      {((mode === "list" && origin) || (mode === "map" && zoomedIn)) && visible.length > 0 && (
        <section className="mt-4">
          <h2 className="px-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            {mode === "list"
              ? `${visible.length} within ${Math.round(radiusKm / 1.609)} miles of ${origin?.label}`
              : me
                ? "Nearest to you"
                : "Nearest to the middle of the map"}
          </h2>
          <ul className="mt-1.5 space-y-2">
            {visible.slice(0, shown).map(({ c, km }) =>
              mode === "list" && c.id === selectedId ? (
                <li key={c.id}>
                  <ChargerCard
                    charger={c}
                    status={statuses?.get(c.id)}
                    reportsOn={reportsOn}
                    km={from ? km : null}
                    onClose={() => setSelectedId(null)}
                    onShowOnMap={() => showOnMap(c)}
                    onAsk={() => ask(c)}
                  />
                </li>
              ) : (
                <li key={c.id}>
                  <ChargerRow
                    charger={c}
                    status={reportsOn ? statuses?.get(c.id) : undefined}
                    km={from ? km : null}
                    active={c.id === selectedId}
                    onOpen={() => {
                      setSelectedId(c.id);
                      if (mode === "map") {
                        setFlyTo({
                          center: [c.lat, c.lng],
                          zoom: Math.max(view?.zoom ?? 14, 14),
                          key: Date.now(),
                        });
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      }
                    }}
                  />
                </li>
              ),
            )}
          </ul>
          {visible.length > shown && (
            <button
              type="button"
              onClick={() => setShown((n) => n + LIST_STEP)}
              className="mt-2 w-full rounded-full bg-muted py-2.5 text-sm font-semibold"
            >
              Show more ({visible.length - shown})
            </button>
          )}
        </section>
      )}

      {!isFetching && !error && chargers && visible.length === 0 && !!area && (
        <div className="mt-4 rounded-2xl bg-muted/60 p-4 text-center text-sm text-muted-foreground">
          {filtered ? "No chargers match those filters here." : "No chargers found here."}
          {mode === "list" && radiusKm < RADII_KM[RADII_KM.length - 1]! ? (
            <button
              type="button"
              onClick={() => setRadiusKm(RADII_KM[RADII_KM.length - 1]!)}
              className="mx-auto mt-3 block rounded-full bg-background px-4 py-2 text-sm font-semibold text-foreground"
            >
              Search wider (15 miles)
            </button>
          ) : (
            <span> {filtered ? "Try fewer filters." : "Try zooming out or another town."}</span>
          )}
        </div>
      )}

      {mode === "list" &&
        origin &&
        visible.length > 0 &&
        visible.length < 5 &&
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
        Charger locations come from{" "}
        <a
          href="https://www.openstreetmap.org/copyright"
          target="_blank"
          rel="noopener noreferrer"
          className="underline"
        >
          OpenStreetMap
        </a>
        {OCM_ENABLED && (
          <>
            {" "}
            and{" "}
            <a
              href="https://openchargemap.org"
              target="_blank"
              rel="noopener noreferrer"
              className="underline"
            >
              Open Charge Map
            </a>
          </>
        )}
        , mapped by volunteers. Distances are as the crow flies. Driver reports show what RevMate
        members saw recently, not live status — check the operator's app before a long trip. Your
        location stays on your phone.
      </p>
      <div className="mt-6">
        <DealsStrip placement="ev_chargers" title="Charging deals" />
      </div>
      <CreatePostModal
        open={!!askAbout}
        onOpenChange={(open) => !open && setAskAbout(null)}
        title="Ask other drivers"
        {...(askAbout ? { initialBody: askText(askAbout) } : {})}
      />
    </main>
  );
}

function ChargerRow({
  charger: c,
  status,
  km,
  active,
  onOpen,
}: {
  charger: Charger;
  status?: ChargerStatus | undefined;
  km: number | null;
  active: boolean;
  onOpen: () => void;
}) {
  return (
    <div
      className={`flex items-stretch gap-2 rounded-2xl bg-card p-3 shadow-sm ring-1 ${active ? "ring-primary" : "ring-border"}`}
    >
      <button type="button" onClick={onOpen} className="flex min-w-0 flex-1 gap-3 text-left">
        <SpeedBadge charger={c} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[15px] font-semibold">{c.name}</span>
          <span
            className={`block truncate text-xs ${c.working === false ? "font-semibold text-destructive" : "text-muted-foreground"}`}
          >
            {[
              c.working === false ? "Reported not working" : null,
              c.operator && c.operator !== c.name.replace(/ charger$/, "") ? c.operator : null,
              c.fee === "free" ? "Free" : null,
              c.customersOnly ? "Customers only" : null,
            ]
              .filter(Boolean)
              .join(" · ") || SPEED_INFO[c.speed].label}
          </span>
          {statusLine(status) && (
            <span
              className={`mt-0.5 block truncate text-xs font-semibold ${statusLine(status)!.tone === "good" ? "text-emerald-700 dark:text-emerald-400" : statusLine(status)!.tone === "bad" ? "text-destructive" : "text-muted-foreground"}`}
            >
              {statusLine(status)!.text}
            </span>
          )}
          {c.connectors.length > 0 && (
            <span className="mt-1.5 flex flex-wrap gap-1">
              {c.connectors.slice(0, 3).map((k) => (
                <span
                  key={k.label}
                  className="rounded-md bg-muted px-1.5 py-0.5 text-[11px] font-semibold"
                >
                  {k.label}
                  {k.kw ? ` ${k.kw}kW` : ""}
                </span>
              ))}
            </span>
          )}
        </span>
      </button>
      <div className="flex shrink-0 flex-col items-end justify-between gap-2">
        {km !== null && (
          <span className="text-sm font-bold tabular-nums">
            {km < 0.16 ? "Here" : chargerDistance(km)}
          </span>
        )}
        <DirectionsButton variant="icon" lat={c.lat} lng={c.lng} name={c.name} />
      </div>
    </div>
  );
}

function Chip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`flex min-h-9 shrink-0 items-center gap-1 rounded-full px-3.5 text-sm font-semibold transition-colors ${
        active ? "bg-foreground text-background" : "bg-muted text-foreground hover:bg-accent"
      }`}
    >
      {children}
    </button>
  );
}

function Legend() {
  return (
    <div className="pointer-events-none absolute bottom-6 left-2 z-10 rounded-xl bg-background/95 px-2.5 py-2 text-[11px] font-medium shadow">
      {(["ultra", "rapid", "fast", "slow"] as const).map((s) => (
        <div key={s} className="flex items-center gap-1.5">
          <span
            className="flex size-4 items-center justify-center rounded-full text-white"
            style={{ background: SPEED_INFO[s].colour }}
          >
            <EvCharger className="size-2.5" strokeWidth={2.5} />
          </span>
          {SPEED_INFO[s].label}
        </div>
      ))}
    </div>
  );
}

function SpeedBadge({ charger }: { charger: Charger }) {
  return (
    <span
      className="flex size-11 shrink-0 flex-col items-center justify-center rounded-xl text-white"
      style={{ background: SPEED_INFO[charger.speed].colour }}
    >
      {charger.maxKw !== null ? (
        <>
          <span className="text-sm font-extrabold leading-none tabular-nums">
            {charger.kwEstimated ? "~" : ""}
            {Math.round(charger.maxKw)}
          </span>
          <span className="text-[10px] font-semibold leading-none opacity-90">kW</span>
        </>
      ) : (
        <PlugZap className="size-5" />
      )}
    </span>
  );
}

function ChargerCard({
  charger: c,
  status,
  reportsOn,
  km,
  onClose,
  onShowOnMap,
  onAsk,
}: {
  charger: Charger;
  status: ChargerStatus | undefined;
  reportsOn: boolean;
  km: number | null;
  onClose: () => void;
  /** Start a post asking other drivers about this charger. */
  onAsk: () => void;
  /** List view: switch to the map with this charger picked. */
  onShowOnMap?: () => void;
}) {
  const speed = SPEED_INFO[c.speed];
  return (
    <section className="mt-3 rounded-3xl bg-card p-4 shadow-sm ring-1 ring-border">
      <div className="flex items-start gap-3">
        <SpeedBadge charger={c} />
        <div className="min-w-0 flex-1">
          <h2 className="text-lg font-bold leading-tight">{c.name}</h2>
          <p className="text-sm text-muted-foreground">
            {[c.operator, km !== null ? chargerDistance(km) : null].filter(Boolean).join(" · ")}
          </p>
          {c.address && <p className="text-sm text-muted-foreground">{c.address}</p>}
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

      <div className="mt-3 flex flex-wrap gap-1.5 text-xs font-semibold">
        <span className="rounded-full px-2.5 py-1 text-white" style={{ background: speed.colour }}>
          {speed.label}
          {c.maxKw !== null && ` · ${c.kwEstimated ? "about " : "up to "}${Math.round(c.maxKw)} kW`}
        </span>
        {c.fee && (
          <span className="rounded-full bg-muted px-2.5 py-1">
            {c.fee === "free" ? "Free to charge" : "Paid"}
          </span>
        )}
        {c.working === false && (
          <span className="rounded-full bg-destructive/15 px-2.5 py-1 text-destructive">
            Reported not working
          </span>
        )}
        {c.customersOnly && (
          <span className="rounded-full bg-amber-500/15 px-2.5 py-1 text-amber-700 dark:text-amber-400">
            Customers only
          </span>
        )}
        {c.parkingFee && <span className="rounded-full bg-muted px-2.5 py-1">Parking fee</span>}
      </div>

      {c.connectors.length > 0 ? (
        <ul className="mt-3 divide-y divide-border/70 rounded-2xl bg-muted/50">
          {c.connectors.map((k) => (
            <li key={k.label} className="flex items-center justify-between px-3 py-2 text-sm">
              <span className="font-medium">
                {k.count ? `${k.count} × ` : ""}
                {k.label}
              </span>
              <span className="text-muted-foreground">
                {k.kw ? `${k.kw} kW` : "Speed not listed"}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 text-sm text-muted-foreground">Plug types aren't listed for this one.</p>
      )}

      <dl className="mt-3 space-y-1 text-sm">
        {c.hours && (
          <div className="flex items-center gap-2">
            <Clock className="size-4 text-muted-foreground" />
            <dd>{c.hours}</dd>
          </div>
        )}
        {c.charge && <DetailRow label="Cost" value={c.charge} />}
        {c.capacity && <DetailRow label="Bays" value={String(c.capacity)} />}
        {c.payment.length > 0 && <DetailRow label="Pay by" value={c.payment.join(", ")} />}
      </dl>

      <ChargerReportPanel chargerId={c.id} status={status} enabled={reportsOn} />

      <div className="mt-4">
        <DirectionsButton lat={c.lat} lng={c.lng} name={c.name} />
      </div>
      <div className={`mt-2 grid gap-2 ${onShowOnMap ? "grid-cols-3" : "grid-cols-2"}`}>
        {onShowOnMap && <ActionTile icon={MapIcon} label="Map" onClick={onShowOnMap} />}
        <ActionTile icon={MessageCircle} label="Ask drivers" onClick={onAsk} />
        <ActionTile icon={Flag} label="Fix info" href={c.fixUrl} />
      </div>
    </section>
  );
}

function ActionTile({
  icon: Icon,
  label,
  onClick,
  href,
}: {
  icon: typeof MapIcon;
  label: string;
  onClick?: () => void;
  href?: string;
}) {
  const className =
    "flex min-h-16 flex-col items-center justify-center gap-1 rounded-2xl bg-muted text-xs font-semibold active:bg-accent";
  const body = (
    <>
      <Icon className="size-5" />
      {label}
    </>
  );
  return href ? (
    <a href={href} target="_blank" rel="noopener noreferrer" className={className}>
      {body}
    </a>
  ) : (
    <button type="button" onClick={onClick} className={className}>
      {body}
    </button>
  );
}

/** What "Ask drivers" starts the post with. */
function askText(c: Charger) {
  const where = c.address ? `${c.name}, ${c.address}` : c.name;
  return `Has anyone used the ${where} charger recently? Is it working OK? #EVcharging `;
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex gap-2">
      <dt className="w-16 shrink-0 text-muted-foreground">{label}</dt>
      <dd className="min-w-0 break-words">{value}</dd>
    </div>
  );
}
