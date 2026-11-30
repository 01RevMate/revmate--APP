import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { ArrowLeftRight, ArrowRight, CarFront, ClipboardList, Plus, Search, X } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useAuthModal } from "@/hooks/useAuthModal";
import { Button } from "@/components/ui/button";
import { MarketListingCard } from "@/components/MarketListingCard";
import { ShareListingButton } from "@/components/ShareListingButton";
import { ListingCardSkeleton } from "@/components/PageSkeletons";
import { fetchSwapListings } from "@/lib/marketplace";
import { isSwapListing, swapTags } from "@/lib/swaps";

export const Route = createFileRoute("/swaps")({
  head: () => ({ meta: [
    { title: "Car Swaps — RevMate" },
    { name: "description", content: "Find UK car swaps on RevMate. Browse photos and swap wishes, propose your car, message owners and manage your agreements." },
    { property: "og:title", content: "Car Swaps — RevMate" },
    { property: "og:description", content: "Browse the car swap feed, post your car and arrange a swap directly with another member." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: SwapsPage,
});

function SwapsPage() {
  const { user } = useAuth();
  const { open } = useAuthModal();
  const [query, setQuery] = useState("");
  const [tag, setTag] = useState("");
  const [mine, setMine] = useState(false);
  const [sort, setSort] = useState("newest");
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["listings", "swaps", user?.id ?? "visitor"],
    queryFn: fetchSwapListings,
    refetchInterval: 120_000,
  });
  const listings = useMemo(() => (data ?? []).filter(isSwapListing), [data]);
  const tags = useMemo(() => [...new Set(listings.flatMap((listing) => swapTags(`${listing.description ?? ""} ${listing.swap_wanted ?? ""}`)))].sort(), [listings]);
  const visible = useMemo(() => listings.filter((listing) => {
    if (mine && listing.user_id !== user?.id) return false;
    const text = [listing.title, listing.headline, listing.description, listing.swap_wanted, listing.make, listing.model, listing.garage_cars?.make, listing.garage_cars?.model].filter(Boolean).join(" ");
    if (tag && !swapTags(text).includes(tag)) return false;
    return query.trim().toLowerCase().split(/\s+/).every((word) => text.toLowerCase().includes(word));
  }).sort((a, b) => sort === "oldest" ? a.created_at.localeCompare(b.created_at) : b.created_at.localeCompare(a.created_at)), [listings, mine, user?.id, query, tag, sort]);

  return (
    <main className="mx-auto max-w-5xl px-4 py-5 sm:py-7">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold"><ArrowLeftRight className="size-6 text-primary" /> Car swaps</h1>
          <p className="mt-1 text-sm text-muted-foreground">{listings.length} car{listings.length === 1 ? "" : "s"} open to swaps</p>
        </div>
        <Button asChild>
          <Link to="/sell" search={{ garageCarId: undefined, swap: true }} onClick={(event) => {
            if (!user) { event.preventDefault(); open("Sign in to post your car for a swap."); }
          }}><Plus /> Post a swap</Link>
        </Button>
      </header>
      <nav aria-label="Buy, sell and swap" className="mt-5 flex flex-wrap gap-2 border-b border-border pb-4">
        <Button variant="outline" asChild><Link to="/marketplace">Buy &amp; Sell</Link></Button>
        <Button variant="secondary" asChild><Link to="/swaps" aria-current="page"><ArrowLeftRight /> Swap feed</Link></Button>
        <Button variant="outline" asChild><Link to="/deals" onClick={(event) => {
          if (!user) { event.preventDefault(); open("Sign in to see your swap proposals and agreements."); }
        }}><ClipboardList /> My swaps</Link></Button>
      </nav>
      <div className="mt-4 flex flex-wrap gap-2">
        <label className="relative min-w-0 flex-1 basis-56">
          <Search className="absolute left-3 top-3 size-4 text-muted-foreground" />
          <input aria-label="Search car swaps" placeholder="Search cars, swap wishes or #tags" value={query} onChange={(event) => setQuery(event.target.value)} className="h-10 w-full rounded-md border border-input bg-background pl-9 pr-3 text-sm" />
        </label>
        <select aria-label="Sort car swaps" value={sort} onChange={(event) => setSort(event.target.value)} className="h-10 rounded-md border border-input bg-background px-3 text-sm">
          <option value="newest">Newest first</option><option value="oldest">Oldest first</option>
        </select>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button variant={mine ? "outline" : "secondary"} size="sm" onClick={() => setMine(false)}>All swaps</Button>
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
            <Button asChild className="mt-4"><Link to="/sell" search={{ garageCarId: undefined, swap: true }} onClick={(event) => {
              if (!user) { event.preventDefault(); open("Sign in to post your car for a swap."); }
            }}><Plus /> Post your car</Link></Button>
          </div>
        ) : <div className="grid items-start gap-6 sm:grid-cols-2">{visible.map((listing) => (
          <article key={listing.id} className="min-w-0">
            <div className="mb-2 flex items-center justify-between gap-2">
              <Link to="/swaps" className="flex items-center gap-1.5 text-xs font-semibold text-primary"><ArrowLeftRight className="size-3.5" /> Car swap</Link>
              <ShareListingButton listingId={listing.id} title={listing.title} isSwap />
            </div>
            {listing.swap_wanted && !listing.swap_wanted.startsWith("Open to ideas") && <div className="mb-2 rounded-md bg-primary/10 px-4 py-2.5"><p className="break-words text-sm font-semibold text-primary"><ArrowLeftRight className="mr-1.5 inline size-4" />Swap for {listing.swap_wanted}</p></div>}
            <MarketListingCard listing={listing} isNewSinceVisit={false} watched={false} canWatch={false} onToggleWatch={() => {}} isMine={listing.user_id === user?.id} />
            <div className="mt-2 rounded-md bg-muted p-4">
              <p className="text-xs font-semibold uppercase text-muted-foreground">Would swap for</p>
              <p className="mt-1 whitespace-pre-line break-words text-sm font-medium">{listing.swap_wanted}</p>
              {listing.description && <p className="mt-2 line-clamp-3 whitespace-pre-line break-words text-sm text-muted-foreground">{listing.description}</p>}
              <div className="mt-2 flex flex-wrap gap-1">{swapTags(`${listing.description ?? ""} ${listing.swap_wanted ?? ""}`).map((value) => <Button key={value} variant="ghost" size="sm" onClick={() => setTag(value)}>#{value}</Button>)}</div>
              <Button asChild variant="outline" className="mt-3 w-full whitespace-normal"><Link to="/marketplace/$listingId" params={{ listingId: listing.id }}>{listing.user_id === user?.id ? "View your swap advert" : "View car & send invitation"}<ArrowRight className="shrink-0" /></Link></Button>
            </div>
          </article>
        ))}</div>}
      </section>
      <p className="mt-6 border-t border-border pt-4 text-xs text-muted-foreground">Swaps are arranged between members. RevMate isn’t part of the agreement and doesn’t hold money or guarantee a swap.</p>
    </main>
  );
}