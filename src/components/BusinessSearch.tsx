import { matchingDeclaredServices } from "@/lib/businessServiceCatalog";
import { BusinessIdentityImage } from "@/components/BusinessIdentityImage";
import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useInfiniteQuery } from "@tanstack/react-query";
import {
  BadgeCheck,
  CalendarCheck,
  CarFront,
  ClipboardCheck,
  Cog,
  Disc3,
  Gauge,
  LayoutGrid,
  Loader2,
  LocateFixed,
  MapPin,
  Navigation,
  PaintBucket,
  Phone,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Store,
  Truck,
  Wrench,
  X,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { Stars } from "@/components/TrustBadge";
import { Button } from "@/components/ui/button";
import { ListRowsSkeleton } from "@/components/PageSkeletons";
import { BUSINESS_CATEGORY_LABELS, openStatus } from "@/lib/businesses";
import {
  coverageLabel,
  directionsUrl,
  NEEDS,
  intentCategories,
  searchBusinesses,
  searchBusinessesV2,
  whereLabel,
  type Coverage,
  type DiscoveryFilters,
  type SearchResult,
} from "@/lib/businessDiscovery";
import { useMyArea } from "@/lib/myArea";
import { describeLocationError, getApproximateLocation } from "@/lib/geolocation";
import { findBusinessSearchDistrict } from "@/lib/businessNearby";
import { useBusinessAccount } from "@/hooks/useBusinessAccount";

const PAGE = 24;

const NEED_ICONS: Record<string, LucideIcon> = {
  service: Wrench,
  electronics: Zap,
  mot: ClipboardCheck,
  tyres: Disc3,
  body: PaintBucket,
  detail: Sparkles,
  ev: Zap,
  parts: Cog,
  buy: CarFront,
  wheels: Disc3,
  wraps: ShieldCheck,
  tuning: Gauge,
  recovery: Truck,
};
/** Friendly icon colours for the category tiles, matching Essentials. */
const NEED_COLOURS = [
  "bg-[#007aff]",
  "bg-[#34c759]",
  "bg-[#ff9500]",
  "bg-[#ff3b30]",
  "bg-[#af52de]",
  "bg-[#30b0c7]",
  "bg-[#5856d6]",
  "bg-[#ff2d55]",
];

const TOP_NEEDS = [
  "service",
  "electronics",
  "mot",
  "tyres",
  "body",
  "detail",
  "ev",
  "parts",
  "buy",
];

// Before the service-areas update the old search's area tiers are mapped to honest labels: its
// "covers your area" match was only a broad postcode-area match, so it becomes "check".
const OLD_TIER: Record<number, Coverage | null> = {
  0: "based_here",
  1: "based_nearby",
  2: "check",
  3: "based_nearby",
  4: "nationwide",
};

async function runSearch(
  v2: boolean,
  f: DiscoveryFilters,
  offset: number,
): Promise<SearchResult[]> {
  if (v2) return searchBusinessesV2(f, offset, PAGE);
  const rows = await searchBusinesses(
    { ...f, scope: f.allUk ? "any" : f.area ? "local" : "any" },
    offset,
    PAGE,
  );
  return rows.map((r) => ({
    ...r,
    photo_url: r.logo_url,
    service_mode: "premises" as const,
    coverage: f.area ? (OLD_TIER[r.match_tier] ?? null) : null,
    phone: null,
    website: null,
    booking_url: null,
    coverage_url: null,
    address: null,
    searched_district: null,
  }));
}

/**
 * Find a car business: what you need, where, and a few filters. Results are ranked by how well they
 * match and where they are, never by payment (at most two paid businesses sit at the top, labelled
 * "Promoted"). A result only says it covers your area when that has been confirmed.
 */
export function BusinessSearch({
  filters,
  onChange,
  v2,
}: {
  filters: DiscoveryFilters;
  onChange: (patch: Partial<DiscoveryFilters>) => void;
  /** The service-areas update (0091) is installed. */
  v2: boolean;
}) {
  const business = useBusinessAccount();
  const [q, setQ] = useState(filters.q ?? "");
  const [area, setArea] = useState(filters.area ?? "");
  const [moreNeeds, setMoreNeeds] = useState(!!filters.need && !TOP_NEEDS.includes(filters.need));
  // Location found on the device or the member's saved area: used for this search only and never
  // put in the link.
  const [privateArea, setPrivateArea] = useState<{
    district: string;
    source: "device" | "saved";
  }>();
  const saved = useMyArea();
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState<string>();
  const lookup = useRef<AbortController | null>(null);
  const changeFilters = useRef(onChange);
  useEffect(() => {
    changeFilters.current = onChange;
  }, [onChange]);
  useEffect(() => () => lookup.current?.abort(), []);

  function cancelLookup() {
    lookup.current?.abort();
    lookup.current = null;
    setLocating(false);
  }

  async function locateMe() {
    if (lookup.current) return;
    const controller = new AbortController();
    lookup.current = controller;
    setLocating(true);
    setLocationError(undefined);
    let located = false;
    try {
      const position = await getApproximateLocation();
      if (controller.signal.aborted) return;
      located = true;
      const district = await findBusinessSearchDistrict(position, fetch, controller.signal);
      if (controller.signal.aborted) return;
      setPrivateArea({ district, source: "device" });
      setArea("");
      changeFilters.current({ q: q.trim() || undefined, area: undefined, allUk: undefined });
    } catch (err) {
      if (!controller.signal.aborted) {
        setLocationError(
          located
            ? "Couldn't find a UK postcode area here. Type a town or postcode instead."
            : describeLocationError(err).help,
        );
      }
    } finally {
      if (lookup.current === controller) {
        lookup.current = null;
        setLocating(false);
      }
    }
  }

  const searchArea = privateArea?.district ?? filters.area;
  const effective: DiscoveryFilters = {
    ...filters,
    ...(privateArea ? { area: privateArea.district } : {}),
  };
  const results = useInfiniteQuery({
    queryKey: ["business-search", v2, effective],
    queryFn: ({ pageParam }) => runSearch(v2, effective, pageParam),
    initialPageParam: 0,
    getNextPageParam: (last, all) => (last.length === PAGE ? all.flat().length : undefined),
    staleTime: 30_000,
  });
  const all = results.data?.pages.flat() ?? [];
  const total = all[0] ? Number(all[0].total_count) : 0;
  const promoted = all.filter((b) => b.promoted).slice(0, 2);
  const shown = [...promoted, ...all.filter((b) => !promoted.includes(b))];
  const isTown = !!searchArea && !/^[A-Z]{1,2}[0-9]/i.test(searchArea.replace(/\s+/g, ""));
  const needs = moreNeeds ? NEEDS : NEEDS.filter((n) => TOP_NEEDS.includes(n.id));

  function submit(e: React.FormEvent) {
    e.preventDefault();
    cancelLookup();
    setLocationError(undefined);
    if (area.trim()) setPrivateArea(undefined);
    onChange({
      q: q.trim() || undefined,
      ...(area.trim() || !privateArea ? { area: area.trim() || undefined } : {}),
    });
  }

  return (
    <main className="mx-auto max-w-5xl px-4 pb-10 pt-5 sm:pt-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Find a car business</h1>
          <p className="mt-1 max-w-xl text-sm text-muted-foreground">
            Garages, MOT, bodywork and more, reviewed by members. Ranked by match, never by who
            pays.
          </p>
        </div>
        <Button asChild variant="outline" className="self-start sm:self-auto">
          <Link to="/businesses/manage">
            <Store className="size-4" />
            {business.hasBusiness ? "Manage your business" : "Add your business"}
          </Link>
        </Button>
      </div>

      <div
        className="no-scrollbar -mx-4 mt-5 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:grid sm:grid-cols-5 sm:overflow-visible sm:px-0 lg:grid-cols-9"
        aria-label="What do you need?"
      >
        {needs.map((n, i) => {
          const Icon = NEED_ICONS[n.id] ?? Wrench;
          const colour = NEED_COLOURS[i % NEED_COLOURS.length];
          const on = filters.need === n.id;
          return (
            <button
              key={n.id}
              type="button"
              aria-pressed={on}
              onClick={() => onChange({ need: on ? undefined : n.id })}
              className={`flex w-[5.5rem] shrink-0 flex-col items-center gap-1.5 rounded-2xl border px-2 py-3 text-center text-xs font-semibold leading-tight transition-colors sm:w-auto ${on ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:bg-accent"}`}
            >
              <span
                className={`app-icon flex size-9 items-center justify-center rounded-full text-white ${colour}`}
              >
                <Icon className="size-[18px]" strokeWidth={2.2} aria-hidden />
              </span>
              {n.label}
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setMoreNeeds((v) => !v)}
          className="flex w-[5.5rem] shrink-0 flex-col items-center gap-1.5 rounded-2xl border border-border bg-card px-2 py-3 text-center text-xs font-semibold leading-tight hover:bg-accent sm:w-auto"
        >
          <LayoutGrid className="size-6 text-primary" aria-hidden />
          {moreNeeds ? "Fewer" : "All categories"}
        </button>
      </div>

      <form onSubmit={submit} className="mt-4 grid gap-2 sm:grid-cols-[1fr_minmax(0,18rem)_auto]">
        <label className="relative">
          <span className="sr-only">What do you need?</span>
          <Search
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="What do you need? e.g. dent repair, MOT"
            className="h-12 w-full rounded-xl border border-input bg-background pl-9 pr-3 text-base sm:text-sm"
          />
        </label>
        <div className="relative">
          <label>
            <span className="sr-only">Town or postcode</span>
            <MapPin
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
            <input
              value={area}
              onChange={(e) => {
                cancelLookup();
                setArea(e.target.value);
              }}
              placeholder={privateArea ? `Near ${privateArea.district}` : "Town or postcode"}
              autoComplete="postal-code"
              className="h-12 w-full rounded-xl border border-input bg-background pl-9 pr-12 text-base sm:text-sm"
            />
          </label>
          <button
            type="button"
            onClick={() => void locateMe()}
            disabled={locating}
            aria-label="Use my location"
            title="Use my location"
            className="absolute right-1.5 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-lg text-primary hover:bg-accent disabled:opacity-60"
          >
            {locating ? (
              <Loader2 className="size-5 animate-spin" aria-hidden />
            ) : (
              <LocateFixed className="size-5" aria-hidden />
            )}
          </button>
        </div>
        <Button type="submit" className="h-12 rounded-xl px-6">
          Search
        </Button>
      </form>

      <div className="mt-2 min-h-5 text-xs text-muted-foreground" aria-live="polite">
        {locating ? (
          <span>Finding your area…</span>
        ) : locationError ? (
          <span role="alert">{locationError}</span>
        ) : searchArea && !filters.allUk ? (
          <span className="inline-flex flex-wrap items-center gap-1.5">
            <span>
              Searching near <strong className="text-foreground">{searchArea.toUpperCase()}</strong>
              {privateArea?.source === "device" && " (from your location)"}
              {privateArea?.source === "saved" && " (your saved area)"}
            </span>
            <button
              type="button"
              className="inline-flex items-center gap-0.5 font-semibold text-foreground underline"
              onClick={() => {
                cancelLookup();
                setPrivateArea(undefined);
                setArea("");
                onChange({ area: undefined });
              }}
            >
              <X className="size-3" aria-hidden /> Clear
            </button>
          </span>
        ) : (
          <span>
            Location only finds your rough area (via Postcodes.io) and isn't saved or shared.
            {saved.available && saved.district && !privateArea && (
              <>
                {" "}
                <button
                  type="button"
                  className="font-semibold text-foreground underline"
                  onClick={() => {
                    setPrivateArea({ district: saved.district!, source: "saved" });
                    setArea("");
                    onChange({ area: undefined, allUk: undefined });
                  }}
                >
                  Use my saved area
                </button>
              </>
            )}
          </span>
        )}
      </div>

      <div className="no-scrollbar -mx-4 mt-2 flex items-center gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
        <Chip
          on={!!filters.openNow}
          onClick={() => onChange({ openNow: filters.openNow ? undefined : true })}
        >
          Open now
        </Chip>
        <Chip
          on={(filters.minRating ?? 0) >= 4}
          onClick={() => onChange({ minRating: (filters.minRating ?? 0) >= 4 ? undefined : 4 })}
        >
          <Star className="size-3.5" aria-hidden /> 4.0+ rated
        </Chip>
        <Chip
          on={!!filters.trusted}
          onClick={() => onChange({ trusted: filters.trusted ? undefined : true })}
        >
          <ShieldCheck className="size-3.5" aria-hidden /> Trusted by members
        </Chip>
        {filters.need === "recovery" && (
          <Chip
            on={/\bev\b/i.test(filters.q ?? "")}
            onClick={() => {
              const on = /\bev\b/i.test(filters.q ?? "");
              setQ(on ? "" : "EV");
              onChange({ q: on ? undefined : "EV" });
            }}
          >
            <Zap className="size-3.5" aria-hidden /> Recovers EVs
          </Chip>
        )}
        {searchArea && (
          <Chip
            on={!!filters.allUk}
            onClick={() => onChange({ allUk: filters.allUk ? undefined : true })}
          >
            Search all UK
          </Chip>
        )}
        <select
          aria-label="Sort"
          value={filters.sort ?? "best"}
          onChange={(e) => onChange({ sort: e.target.value === "rating" ? "rating" : undefined })}
          className="ml-auto h-9 shrink-0 rounded-full border border-input bg-background px-3 text-sm font-medium"
        >
          <option value="best">Sort: Best match</option>
          <option value="rating">Sort: Top rated</option>
        </select>
      </div>

      {results.isLoading && <ListRowsSkeleton />}
      {results.isError && (
        <div role="alert" className="mt-6 rounded-2xl border border-border p-4 text-sm">
          <p className="font-semibold">Search isn't working just now.</p>
          <p className="mt-1 text-muted-foreground">Your search is kept, so you can try again.</p>
          <Button variant="outline" className="mt-3" onClick={() => void results.refetch()}>
            Try again
          </Button>
        </div>
      )}
      {!results.isLoading && !results.isError && total > 0 && (
        <p className="mt-4 text-sm font-medium text-muted-foreground" aria-live="polite">
          {total} {total === 1 ? "business" : "businesses"} found
          {searchArea && !filters.allUk ? ` near ${searchArea.toUpperCase()}` : ""}
          {filters.allUk ? " across the UK" : ""}
        </p>
      )}
      {isTown && v2 && !filters.allUk && total > 0 && (
        <p className="mt-1 text-xs text-muted-foreground">
          Mobile services can't be matched to a town. Enter a postcode to see which ones cover you.
        </p>
      )}

      <ul className="mt-3 grid grid-cols-[minmax(0,1fr)] gap-3 lg:grid-cols-2">
        {shown.map((b) => (
          <BusinessResultCard
            key={b.id}
            b={b}
            labelPromoted={promoted.includes(b)}
            areaActive={!!searchArea}
            matchedCategories={
              NEEDS.find((n) => n.id === filters.need)?.categories ??
              intentCategories(filters.q ?? "")
            }
          />
        ))}
      </ul>

      {results.hasNextPage && (
        <Button
          variant="outline"
          className="mx-auto mt-5 flex"
          disabled={results.isFetchingNextPage}
          onClick={() => void results.fetchNextPage()}
        >
          {results.isFetchingNextPage && <Loader2 className="animate-spin" />} Show more
        </Button>
      )}

      {!results.isLoading && !results.isError && total === 0 && (
        <div className="mt-6 rounded-2xl border border-dashed border-border p-6 text-center text-sm">
          <p className="font-semibold">
            {searchArea && !filters.allUk
              ? `No matching businesses near ${searchArea.toUpperCase()} yet`
              : "No businesses match that yet"}
          </p>
          <p className="mt-1 text-muted-foreground">
            Try a different area or category
            {searchArea && !filters.allUk ? ", or search the whole UK." : "."}
          </p>
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            {searchArea && !filters.allUk && (
              <Button variant="outline" onClick={() => onChange({ allUk: true })}>
                Search all UK
              </Button>
            )}
            {(filters.need || filters.openNow || filters.minRating || filters.trusted) && (
              <Button
                variant="ghost"
                onClick={() =>
                  onChange({
                    need: undefined,
                    openNow: undefined,
                    minRating: undefined,
                    trusted: undefined,
                  })
                }
              >
                Clear filters
              </Button>
            )}
          </div>
          <p className="mt-4 text-xs text-muted-foreground">
            Run a car business?{" "}
            <Link to="/businesses/manage" className="font-semibold underline">
              Add it to RevMate
            </Link>
          </p>
        </div>
      )}
    </main>
  );
}

function Chip({
  on,
  onClick,
  children,
}: {
  on: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={`inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 text-sm font-medium ${on ? "border-primary bg-primary text-primary-foreground" : "border-input bg-background hover:bg-accent"}`}
    >
      {children}
    </button>
  );
}

export function BusinessResultCard({
  b,
  labelPromoted,
  areaActive,
  matchedCategories = [],
}: {
  b: SearchResult;
  labelPromoted: boolean;
  areaActive: boolean;
  matchedCategories?: string[];
}) {
  const status = openStatus(b.opening_hours);
  const place = areaActive ? coverageLabel(b) : whereLabel(b);
  const matches = matchingDeclaredServices(b.services, matchedCategories);
  const orderedServices = [...new Set([...matches, ...(b.services ?? [])])];
  const services = orderedServices.slice(0, 3);
  const book = b.booking_url;
  return (
    <li className="flex min-w-0 gap-3 rounded-2xl border border-border bg-card p-3">
      <Link
        to="/businesses/$businessId"
        params={{ businessId: b.id }}
        className="flex min-w-0 flex-1 gap-3 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span className="flex size-24 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-muted sm:size-28">
          <BusinessIdentityImage logo={b.logo_url} photo={b.photo_url} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-start gap-1.5">
            <span className="line-clamp-2 break-words font-semibold leading-snug">{b.name}</span>
            {b.verified && (
              <BadgeCheck
                className="mt-0.5 size-4 shrink-0 text-primary"
                aria-label="Verified by RevMate"
              />
            )}
          </span>
          {labelPromoted && (
            <span className="mt-0.5 inline-block rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-700 dark:text-amber-300">
              Promoted
            </span>
          )}
          <span className="mt-0.5 flex items-center gap-1 text-sm">
            {b.reviews_count > 0 ? (
              <>
                <Stars rating={Number(b.rating_avg)} className="size-3.5" />
                <span className="font-semibold">{Number(b.rating_avg).toFixed(1)}</span>
                <span className="text-muted-foreground">({b.reviews_count})</span>
              </>
            ) : (
              <span className="text-xs text-muted-foreground">No RevMate reviews yet</span>
            )}
          </span>
          <span className="mt-0.5 block truncate text-xs text-muted-foreground">
            {services.length > 0
              ? services.join(" · ") +
                (orderedServices.length > 3 ? ` · +${orderedServices.length - 3} more` : "")
              : (BUSINESS_CATEGORY_LABELS[b.category] ?? b.category)}
          </span>
          {place && (
            <span
              className={`mt-0.5 flex items-center gap-1 text-xs ${b.coverage === "covers" || b.coverage === "based_here" ? "font-semibold text-emerald-700 dark:text-emerald-400" : "text-muted-foreground"}`}
            >
              {b.service_mode === "mobile" ? (
                <Truck className="size-3.5 shrink-0" aria-hidden />
              ) : (
                <MapPin className="size-3.5 shrink-0" aria-hidden />
              )}
              <span className="truncate">{place}</span>
            </span>
          )}
          {status && (
            <span className="mt-1 flex items-center gap-1.5 text-xs">
              <span
                className={`rounded-full px-1.5 py-0.5 font-semibold ${status.open ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300" : "bg-muted text-muted-foreground"}`}
              >
                {status.open ? "Open now" : "Closed"}
              </span>
              <span className="text-muted-foreground">{status.text}</span>
            </span>
          )}
        </span>
      </Link>
      <div className="flex shrink-0 flex-col gap-2">
        {b.phone && (
          <a
            href={`tel:${b.phone.replace(/\s+/g, "")}`}
            aria-label={`Call ${b.name}`}
            className="flex size-10 items-center justify-center rounded-full border border-input hover:bg-accent"
          >
            <Phone className="size-4" aria-hidden />
          </a>
        )}
        {b.address && b.service_mode !== "mobile" && (
          <a
            href={directionsUrl(b.name, b.address)}
            target="_blank"
            rel="noreferrer"
            aria-label={`Directions to ${b.name}`}
            className="flex size-10 items-center justify-center rounded-full border border-input hover:bg-accent"
          >
            <Navigation className="size-4" aria-hidden />
          </a>
        )}
        {book && (
          <a
            href={book}
            target="_blank"
            rel="noreferrer nofollow"
            aria-label={`Book or enquire with ${b.name}`}
            className="flex size-10 items-center justify-center rounded-full border border-input hover:bg-accent"
          >
            <CalendarCheck className="size-4" aria-hidden />
          </a>
        )}
      </div>
    </li>
  );
}
