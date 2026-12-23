import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Sparkles } from "lucide-react";
import { fetchDailyFind, isTestAdvert } from "@/lib/growth";
import { fetchListingById } from "@/lib/listings";
import { formatPrice } from "@/lib/marketplace";

/** "Find of the day": one live advert an admin picked. Nothing shows without one. */
export function DailyFindCard() {
  const { data: find } = useQuery({
    queryKey: ["daily-find"],
    queryFn: fetchDailyFind,
    staleTime: 10 * 60_000,
  });
  const { data: listing } = useQuery({
    queryKey: ["daily-find", "listing", find?.listing_id],
    queryFn: () => fetchListingById(find!.listing_id),
    enabled: !!find?.listing_id,
    staleTime: 10 * 60_000,
  });
  if (!find || !listing || listing.status !== "active" || isTestAdvert(listing.title)) return null;
  const photo = listing.photos?.[0];
  return (
    <Link
      to="/marketplace/$listingId"
      params={{ listingId: listing.id }}
      className="flex items-center gap-3 rounded-2xl border border-border bg-card p-2 pr-3 active:scale-[0.99]"
    >
      {photo ? (
        <img
          src={photo}
          alt={listing.title}
          className="size-16 shrink-0 rounded-xl bg-muted object-cover"
        />
      ) : (
        <span className="size-16 shrink-0 rounded-xl bg-muted" />
      )}
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1 text-xs font-semibold text-primary">
          <Sparkles className="size-3.5" aria-hidden /> Find of the day
        </span>
        <span className="block truncate font-semibold">{listing.title}</span>
        <span className="block truncate text-xs text-muted-foreground">
          {listing.price != null ? formatPrice(listing.price) : "Swap"}
          {find.note ? ` · ${find.note}` : ""}
        </span>
      </span>
    </Link>
  );
}
