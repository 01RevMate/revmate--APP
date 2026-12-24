import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { fetchPartsSummaries, isBreaking } from "@/lib/breaking";
import { formatDistanceToNowStrict } from "date-fns";
import { Camera, Eye, Gavel, Heart, MapPin, Star, TrendingDown, Wrench } from "lucide-react";
import {
  formatPrice,
  hasRecentPriceDrop,
  isFeatured,
  isNewToday,
  type MarketListing,
} from "@/lib/marketplace";
import { isAutomatic } from "@/lib/vehicleSpecs";
import { PART_CATEGORY_LABELS, type MyCar, type PriceGuide } from "@/lib/marketDeals";
import { PriceGuideBadge } from "@/components/PriceGuideBadge";
import { SkeletonImage } from "@/components/SkeletonImage";
import { roughMiles } from "@/lib/myArea";
import { auctionEnded, isAuction, timeLeft } from "@/lib/auctions";
import { dealIntent, intentPriceLabel, wantsLine } from "@/lib/dealIntent";
import { listingCondition } from "@/lib/carCondition";
import { CarConditionBadge } from "@/components/CarCondition";
import { IntentBadge } from "@/components/DealIntentBits";

/**
 * A marketplace tile built to be scanned fast: photo first, price as the
 * loudest thing on the card, then the handful of facts buyers filter on in
 * their heads (year, make/model, miles, area). Badges only ever reflect real
 * data — new, price dropped, featured — never invented urgency.
 */
export function MarketListingCard({
  listing,
  isNewSinceVisit,
  watched,
  canWatch,
  onToggleWatch,
  isMine,
  miles = null,
  fits = null,
  guide = null,
}: {
  listing: MarketListing;
  isNewSinceVisit: boolean;
  watched: boolean;
  canWatch: boolean;
  onToggleWatch: () => void;
  isMine: boolean;
  /** Distance from the buyer's postcode, when they've set one. */
  miles?: number | null;
  /** The buyer's garage car this part fits. */
  fits?: MyCar | null;
  guide?: PriceGuide | null;
}) {
  const car = listing.garage_cars;
  const catalog = listing.cars;
  const drop = hasRecentPriceDrop(listing);
  const intent = dealIntent(listing);
  const breaking = isBreaking(listing);
  const { data: partsLeft } = useQuery({
    queryKey: ["breaker-summary", listing.id],
    queryFn: async () => (await fetchPartsSummaries([listing.id])).get(listing.id) ?? null,
    enabled: breaking,
    staleTime: 60_000,
  });
  const wants =
    listing.type === "car" && listing.open_to_swaps ? wantsLine(listing.swap_wanted) : null;
  const featured = isFeatured(listing);
  const saving =
    drop && listing.previous_price != null && listing.price != null
      ? Number(listing.previous_price) - Number(listing.price)
      : 0;
  const make = listing.make ?? car?.make ?? catalog?.make;
  const model = listing.model ?? car?.model ?? catalog?.model;
  const facts =
    listing.type === "car"
      ? [
          listing.year ?? car?.year,
          [make, model].filter(Boolean).join(" ") || null,
          listing.mileage != null ? `${listing.mileage.toLocaleString("en-GB")} mi` : null,
          listing.transmission
            ? isAutomatic(listing.transmission)
              ? "Auto"
              : listing.transmission === "manual"
                ? "Manual"
                : null
            : null,
        ]
      : [
          (listing.part_category && PART_CATEGORY_LABELS[listing.part_category]) || "Part",
          make ? `fits ${[make, model].filter(Boolean).join(" ")}` : null,
        ];
  const photoCount = listing.photos?.length ?? 0;

  return (
    <div className="relative h-full">
      <Link
        to="/marketplace/$listingId"
        params={{ listingId: listing.id }}
        className={`media-card group flex h-full flex-col overflow-hidden rounded-xl border bg-card transition-shadow ${featured ? "border-amber-400 ring-1 ring-amber-400" : "border-border"}`}
      >
        <div className="relative aspect-[4/3] overflow-hidden bg-muted">
          {listing.photos?.[0] ? (
            <SkeletonImage
              src={listing.photos[0]}
              alt={listing.title}
              loading="lazy"
              className="size-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
          ) : (
            <div className="flex size-full items-center justify-center text-xs text-muted-foreground">
              No photo
            </div>
          )}
          {/* One badge at most, the most useful one, so the photo stays clear.
              "New" isn't a badge: the time ("2 hours ago") is under the title. */}
          {(() => {
            const badges = [
              isAuction(listing) && listing.auction_ends_at && (
                <Badge key="auction" className="bg-violet-600 text-white">
                  <Gavel className="size-2.5" />{" "}
                  {auctionEnded(listing)
                    ? "Auction ended"
                    : `${listing.bid_count ?? 0} bid${listing.bid_count === 1 ? "" : "s"} · ${timeLeft(listing.auction_ends_at)}`}
                </Badge>
              ),
              isMine && (
                <Badge key="mine" className="bg-primary text-primary-foreground">
                  Your ad
                </Badge>
              ),
              breaking && (
                <Badge key="breaking" className="bg-orange-600 text-white">
                  <Wrench className="size-2.5" /> Breaking
                </Badge>
              ),
              listing.type === "car" && listing.open_to_swaps && (
                <IntentBadge key="intent" intent={intent} />
              ),
              featured && (
                <Badge key="featured" className="bg-amber-400 text-amber-950">
                  <Star className="size-2.5" fill="currentColor" /> Featured
                </Badge>
              ),
              drop && (
                <Badge key="drop" className="bg-red-600 text-white">
                  <TrendingDown className="size-2.5" /> Price drop
                </Badge>
              ),
              fits && !isMine && (
                <Badge key="fits" className="bg-sky-600 text-white">
                  Fits your {fits.nickname}
                </Badge>
              ),
            ].filter(Boolean);
            return badges.length > 0 ? (
              <div className="absolute left-1.5 top-1.5">{badges[0]}</div>
            ) : null;
          })()}
          {/* How it runs is too important to lose to the one-badge rule. */}
          {(() => {
            const condition = breaking ? null : listingCondition(listing);
            return condition ? (
              <CarConditionBadge condition={condition} className="absolute bottom-1.5 left-1.5" />
            ) : null;
          })()}
          {photoCount > 1 && (
            <span className="absolute bottom-1.5 right-1.5 flex items-center gap-0.5 rounded bg-black/55 px-1.5 py-0.5 text-[10px] font-semibold text-white">
              <Camera className="size-3" /> {photoCount}
            </span>
          )}
        </div>

        <div className="flex flex-1 flex-col p-2.5">
          <div className="flex flex-wrap items-baseline gap-x-1.5">
            <span className="text-lg font-extrabold leading-tight tracking-tight sm:text-xl">
              {breaking
                ? "Breaking"
                : listing.type === "car" && listing.open_to_swaps
                  ? intentPriceLabel(intent, listing.price)
                  : formatPrice(listing.price)}
            </span>
            {drop && (
              <span className="text-xs text-muted-foreground line-through">
                {formatPrice(listing.previous_price)}
              </span>
            )}
          </div>
          {breaking && partsLeft && (
            <p className="text-[11px] font-bold text-primary">
              {partsLeft.left} part{partsLeft.left === 1 ? "" : "s"} left
              {partsLeft.from != null ? ` · from ${formatPrice(partsLeft.from)}` : ""}
            </p>
          )}
          {saving > 0 && (
            <p className="text-[11px] font-bold text-red-600">Save {formatPrice(saving)}</p>
          )}
          {!breaking && guide && guide.tone !== "high" && <PriceGuideBadge guide={guide} compact />}
          <p className="mt-0.5 line-clamp-1 text-sm font-medium">{listing.title}</p>
          {wants && <p className="line-clamp-1 text-xs font-medium text-primary">Wants: {wants}</p>}
          <p className="line-clamp-1 text-xs text-muted-foreground">
            {facts.filter(Boolean).join(" · ")}
          </p>
          <div className="mt-auto flex items-center gap-2 pt-1.5 text-[11px] text-muted-foreground">
            {(listing.location_area || miles != null) && (
              <span className="flex min-w-0 items-center gap-0.5 truncate">
                <MapPin className="size-3 shrink-0" />
                {miles != null
                  ? `${miles < 1 ? "<1 mi" : roughMiles(miles)}${listing.location_area ? ` · ${listing.location_area}` : ""}`
                  : listing.location_area}
              </span>
            )}
            <span className="shrink-0">
              {formatDistanceToNowStrict(new Date(listing.created_at), { addSuffix: true })}
            </span>
            {listing.saves_count > 0 && (
              <span className="ml-auto flex shrink-0 items-center gap-0.5">
                <Heart className="size-3" /> {listing.saves_count}
              </span>
            )}
            {listing.saves_count === 0 && listing.views_count > 0 && (
              <span className="ml-auto flex shrink-0 items-center gap-0.5">
                <Eye className="size-3" /> {listing.views_count}
              </span>
            )}
          </div>
        </div>
      </Link>
      {/* Beside the link, not inside it, so each can be reached on its own. */}
      {canWatch && !isMine && (
        <button
          type="button"
          onClick={onToggleWatch}
          aria-label={watched ? "Remove from watchlist" : "Add to watchlist"}
          // 44×44 tap area; the visible 32px circle stays where it always was.
          className="group/watch absolute right-px top-px flex size-11 items-center justify-center focus-visible:outline-none"
        >
          <span className="flex size-8 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur transition-transform group-active/watch:scale-90 group-focus-visible/watch:ring-2 group-focus-visible/watch:ring-white group-focus-visible/watch:ring-offset-2 group-focus-visible/watch:ring-offset-black/40">
            <Heart
              className={`size-4 ${watched ? "text-red-500" : ""}`}
              fill={watched ? "currentColor" : "none"}
            />
          </span>
        </button>
      )}
    </div>
  );
}

function Badge({ className, children }: { className: string; children: React.ReactNode }) {
  return (
    <span
      className={`flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide shadow ${className}`}
    >
      {children}
    </span>
  );
}
