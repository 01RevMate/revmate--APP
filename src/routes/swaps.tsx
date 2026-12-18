import { createFileRoute, Link } from "@tanstack/react-router";
import { ListYourCarCTA } from "@/components/ListYourCarCTA";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { ArrowLeftRight, CarFront, ClipboardList, Plus, Search, X } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useAuthModal } from "@/hooks/useAuthModal";
import { Button } from "@/components/ui/button";
import { MarketListingCard } from "@/components/MarketListingCard";
import { ListingCardSkeleton } from "@/components/PageSkeletons";
import { fetchSwapListings } from "@/lib/marketplace";
import { isSwapListing, swapTags } from "@/lib/swaps";
import { dealIntent, INTENT_INFO, type DealIntent } from "@/lib/dealIntent";
import { seo } from "@/lib/seo";
import { fetchListingLinksSeo } from "@/lib/seoData";
import { CrawlableListings, listingItemList } from "@/components/CrawlableListings";

export const Route = createFileRoute("/swaps")({
  // Server only: the newest live swap adverts go into the HTML for Google.
  loader: () => fetchListingLinksSeo({ swapsOnly: true }),
  head: ({ loaderData }) =>
    seo({
      jsonLd: listingItemList(loaderData ?? null, "Cars up for swap on RevMate"),
      title: "Cars up for swap — RevMate",
      description:
        "Browse UK car swaps on RevMate. See photos and what each owner would swap for, message them free, and post your own car in a couple of minutes.",
      path: "/swaps",
      image: "/og-swaps.png",
      imageAlt: "Cars up for swap on RevMate",
      extraMeta: [
        { property: "og:image:width", content: "1200" },
        { property: "og:image:height", content: "630" },
      ],
    }),
  component: SwapsPage,
});

function SwapsPage() {
  const seoListings = Route.useLoaderData();
  const { user } = useAuth();
  const { open } = useAuthModal();
  const [query, setQuery] = useState("");
  const [tag, setTag] = useState("");
  const [mine, setMine] = useState(false);
  const [sort, setSort] = useState("newest");
  const [kind, setKind] = useState<DealIntent | "">("");
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["listings", "swaps", user?.id ?? "visitor"],
    queryFn: fetchSwapListings,
    refetchInterval: 120_000,
  });
  const listings = useMemo(() => (data ?? []).filter(isSwapListing), [data]);
  const tags = useMemo(() => [...new Set(listings.flatMap((listing) => swapTags(`${listing.description ?? ""} ${listing.swap_wanted ?? ""}`)))].sort(), [listings]);
  const visible = useMemo(() => listings.filter((listing) => {
    if (mine && listing.user_id !== user?.id) return false;
    if (kind && dealIntent(listing) !== kind) return false;
    const text = [listing.title, listing.headline, listing.description, listing.swap_wanted, listing.make, listing.model, listing.garage_cars?.make, listing.garage_cars?.model].filter(Boolean).join(" ");
    if (tag && !swapTags(text).includes(tag)) return false;
    return query.trim().toLowerCase().split(/\s+/).every((word) => text.toLowerCase().includes(word));
  }).sort((a, b) => sort === "oldest" ? a.created_at.localeCompare(b.created_at) : b.created_at.localeCompare(a.created_at)), [listings, mine, user?.id, query, tag, sort, kind]);

  return (
    <main className="mx-auto max-w-5xl px-4 py-5 sm:py-7">
      <CrawlableListings listings={seoListings ?? null} />
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold"><ArrowLeftRight className="size-6 text-primary" /> Car swaps</h1>
          <p className="mt-1 text-sm text-muted-foreground">{isLoading ? "Loading swaps…" : isError ? "Couldn't load swaps" : `${listings.length} car${listings.length === 1 ? "" : "s"} open to swaps`}</p>
        </div>
      </header>
      {/* Visitors go to the swap-free page, which saves their advert before they join. */}
      <ListYourCarCTA kind="swap" className="mt-4" />
      <nav aria-label="Buy, sell and swap" className="mt-5 flex flex-wrap gap-2 border-b border-border pb-4">
        <Button variant="outline" asChild><Link to="/marketplace">Buy &amp; Sell</Link></Button>
        <Button variant="secondary" asChild><Link to="/swaps" aria-current="page"><ArrowLeftRight /> Swap feed</Link></Button>
        <Button variant="outline" asChild><Link to="/deals" onClick={(event) => {
          if (!user) { event.preventDefault(); open("Sign in to see your swap proposals and agreements."); }
        }}><ClipboardList /> My swaps</Link></Button>
      </nav>
      <div className="mt-4 flex flex-wrap gap-2">
        <label className="relative min-w-0 flex-1 basis-40">
          <Search className="absolute left-3 top-3 size-4 text-muted-foreground" />
          <input aria-label="Search car swaps" placeholder="Search cars, swap wishes or #tags" value={query} onChange={(event) => setQuery(event.target.value)} className="h-10 w-full rounded-md border border-input bg-background pl-9 pr-3 text-sm" />
        </label>
        <select aria-label="Sort car swaps" value={sort} onChange={(event) => setSort(event.target.value)} className="h-10 rounded-md border border-input bg-background px-3 text-sm">
          <option value="newest">Newest first</option><option value="oldest">Oldest first</option>
        </select>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button variant={!mine && !kind ? "secondary" : "outline"} size="sm" onClick={() => { setMine(false); setKind(""); }}>All</Button>
        {(["swap", "sale_or_swap", "looking"] as const).map((value) => (
          <Button key={value} variant={kind === value ? "secondary" : "outline"} size="sm" aria-pressed={kind === value} onClick={() => setKind(kind === value ? "" : value)}>
            <span className={`size-2 rounded-full ${INTENT_INFO[value].dot}`} />{INTENT_INFO[value].label}
          </Button>
        ))}
        <Button variant={mine ? "secondary" : "outline"} size="sm" onClick={() => user ? setMine(true) : open("Sign in to see your swap adverts.")}>My adverts</Button>
        {tags.map((value) => <Button key={value} size="sm" variant={tag === value ? "secondary" : "ghost"} onClick={() => setTag(tag === value ? "" : value)}>#{value}</Button>)}
        {(tag || query) && <Button variant="ghost" size="sm" onClick={() => { setTag(""); setQuery(""); }}><X /> Clear</Button>}
      </div>
      <section aria-label="Car swap feed" className="mt-5">
        {isLoading ? <div className="grid gap-5 sm:grid-cols-2">{[0, 1].map((item) => <ListingCardSkeleton key={item} />)}</div> : isError ? (
          <div className="py-12 text-center"><p className="text-muted-foreground">Couldn’t load swaps right now.</p><Button variant="outline" className="mt-3" onClick={() => void refetch()}>Try again</Button></div>
        ) : visible.length === 0 ? (
          <div className="py-12 text-center">
            <CarFront className="mx-auto size-10 text-muted-foreground" />
            <h2 className="mt-3 text-lg font-semibold">{query || tag ? "No matching swaps" : mine ? "No swap adverts yet" : "No cars posted for swaps yet"}</h2>
            <Button asChild className="mt-4">
              <Link to="/sell" search={{ garageCarId: undefined, swap: true }}>
                <Plus /> Swap your car
              </Link>
            </Button>
          </div>
        ) : <div className="grid grid-cols-2 items-start gap-3 sm:grid-cols-3">{visible.map((listing) => (
          <MarketListingCard key={listing.id} listing={listing} isNewSinceVisit={false} watched={false} canWatch={false} onToggleWatch={() => {}} isMine={listing.user_id === user?.id} />
        ))}</div>}
      </section>
      <p className="mt-6 border-t border-border pt-4 text-xs text-muted-foreground">Swaps are arranged between members. RevMate isn’t part of the agreement and doesn’t hold money or guarantee a swap.</p>
    </main>
  );
}