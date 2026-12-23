import { useEffect, useRef, useState } from "react";
import { dealIntent, intentHeadline, intentPriceLabel } from "@/lib/dealIntent";
import { IntentBadge } from "@/components/DealIntentBits";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeftRight,
  Gavel,
  HandCoins,
  MapPin,
  MessageCircle,
  Package,
  ShieldCheck,
  Star,
  Tag,
  Timer,
  Truck,
} from "lucide-react";
import { Avatar } from "@/components/Avatar";
import { FactGrid } from "@/components/ListingSpecSheet";
import { auctionEnded, timeLeft, type AuctionFields } from "@/lib/auctions";
import { CONDITION_LABELS, fetchSellerStats } from "@/lib/marketDeals";
import { formatPrice } from "@/lib/marketplace";
import { isBreaking } from "@/lib/breaking";
import { displayUsernameWithoutAt } from "@/lib/usernames";
import { swapValueLabel } from "@/lib/swapAdvert";

type SummaryListing = Omit<AuctionFields, "sale_format"> & {
  sale_format?: string;
  id: string;
  user_id: string;
  type: string;
  status: string;
  price: number | string | null;
  previous_price?: number | string | null;
  mileage?: number | null;
  item_condition?: string | null;
  location_area?: string | null;
  location_district?: string | null;
  collection_available?: boolean;
  postage_available?: boolean;
  postage_price?: number | string | null;
  open_to_offers?: boolean;
  open_to_swaps?: boolean;
  swap_wanted?: string | null;
  profiles: { username: string; avatar_url: string | null } | null;
};

/**
 * The top of an advert, laid out like the big car sites: title, a big price,
 * where it is, the key facts in a grid, the buttons side by side, then who's
 * selling. Once the buttons scroll away, a bar with the price and Message
 * stays at the bottom of the screen.
 */
export function ListingSummary({
  listing,
  title,
  headline,
  isOwner,
  priceDropText,
  onMessage,
  onBid,
  onOffer,
  swapAction,
  keyFacts,
}: {
  listing: SummaryListing;
  title: string;
  headline?: string | null;
  isOwner: boolean;
  priceDropText?: React.ReactNode;
  onMessage: () => void;
  onBid?: (() => void) | undefined;
  onOffer?: (() => void) | undefined;
  /** "Swap with my car" button, shown under Message on swap adverts. */
  swapAction?: React.ReactNode;
  /** Key facts for a car (year, mileage, fuel…), shown as a grid under the price. */
  keyFacts?: React.ReactNode;
}) {
  const auction = listing.sale_format === "auction";
  const ended = auction && auctionEnded({ auction_ends_at: listing.auction_ends_at ?? null });
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!auction || ended) return;
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, [auction, ended]);

  const { data: stats } = useQuery({
    queryKey: ["seller-stats", listing.user_id],
    queryFn: () => fetchSellerStats(listing.user_id),
    staleTime: 5 * 60_000,
    retry: false,
  });

  const price = isBreaking(listing)
    ? "Breaking for parts"
    : auction
      ? formatPrice(listing.current_bid ?? listing.start_price ?? listing.price)
      : listing.type === "car" && listing.open_to_swaps
        ? intentPriceLabel(dealIntent(listing), listing.price)
        : formatPrice(listing.price);
  const swapHead =
    !auction && listing.type === "car" && listing.open_to_swaps
      ? intentHeadline(dealIntent(listing), listing.price, listing.swap_wanted)
      : null;
  const area = listing.location_district || listing.location_area;
  const collection = [
    listing.collection_available !== false && area ? `Collection from ${area}` : null,
    listing.postage_available
      ? listing.postage_price != null && Number(listing.postage_price) > 0
        ? `Postage ${formatPrice(listing.postage_price)}`
        : "Free postage"
      : null,
  ].filter(Boolean);
  const condition =
    listing.type === "part"
      ? (listing.item_condition && CONDITION_LABELS[listing.item_condition]) || "Used"
      : listing.mileage != null
        ? `Used · ${listing.mileage.toLocaleString("en-GB")} miles`
        : "Used";
  const active = listing.status === "active" && !ended;

  const secondary: { label: string; icon: typeof Tag; run: () => void } | null =
    auction && onBid
      ? { label: "Bid", icon: Gavel, run: onBid }
      : swapAction
        ? {
            label: "Swap",
            icon: ArrowLeftRight,
            run: () =>
              document.querySelector<HTMLButtonElement>("[data-swap-action] button")?.click(),
          }
        : onOffer && listing.open_to_offers
          ? { label: "Offer", icon: HandCoins, run: onOffer }
          : null;
  const messageLabel =
    swapHead && dealIntent(listing) !== "sale_or_swap" ? "Message owner" : "Message seller";
  const canAct = !isOwner && active;
  const partFacts =
    listing.type === "part"
      ? [
          { icon: Package, label: "Condition", value: condition },
          listing.postage_available
            ? {
                icon: Truck,
                label: "Postage",
                value:
                  listing.postage_price != null && Number(listing.postage_price) > 0
                    ? formatPrice(listing.postage_price)
                    : "Free",
              }
            : null,
          area && listing.collection_available !== false
            ? { icon: MapPin, label: "Collect from", value: area }
            : null,
        ].filter((f): f is { icon: typeof Tag; label: string; value: string } => !!f)
      : [];

  // The bottom bar shows once the main buttons have scrolled off screen.
  const actionsRef = useRef<HTMLDivElement>(null);
  const [actionsGone, setActionsGone] = useState(false);
  useEffect(() => {
    if (!canAct) return;
    // Read the buttons' position on each scroll, so it works however the
    // page re-renders.
    let frame = 0;
    const check = () => {
      frame = 0;
      const el = actionsRef.current;
      setActionsGone(!!el && el.getBoundingClientRect().bottom < 0);
    };
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(check);
    };
    check();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [canAct]);

  return (
    <section className="mt-4">
      <h1 className="text-[1.6rem] font-extrabold leading-tight tracking-tight">{title}</h1>
      {headline && <p className="mt-1 text-[15px] text-muted-foreground">{headline}</p>}

      <div className="mt-3">
        {auction && (
          <p className="mb-1 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-primary">
            <Gavel className="size-3.5" /> {ended ? "Auction ended" : "Live auction"}
          </p>
        )}
        {swapHead ? (
          <>
            <IntentBadge intent={dealIntent(listing)} className="mb-1.5" />
            <p className="break-words text-3xl font-extrabold tabular-nums tracking-tight">
              {swapHead.big}
            </p>
            {swapHead.sub && (
              <p className="mt-0.5 break-words text-base font-semibold text-primary">
                {swapHead.sub}
              </p>
            )}
          </>
        ) : (
          <p className="break-words text-[2.4rem] font-extrabold leading-none tabular-nums tracking-tight">
            {price}
          </p>
        )}
        {auction ? (
          <div className="mt-2 flex flex-wrap gap-1.5 text-sm">
            <span className="rounded-full bg-muted px-2.5 py-1 font-semibold">
              {listing.bid_count ?? 0} bid{listing.bid_count === 1 ? "" : "s"}
            </span>
            {!ended && listing.auction_ends_at && (
              <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-1 font-semibold tabular-nums">
                <Timer className="size-3.5" /> {timeLeft(listing.auction_ends_at, now)} left
              </span>
            )}
            <span className="rounded-full bg-muted px-2.5 py-1 text-muted-foreground">
              {!listing.has_reserve
                ? "No reserve"
                : listing.reserve_met
                  ? "Reserve met"
                  : "Reserve not met"}
            </span>
          </div>
        ) : (
          <>
            {priceDropText}
            {listing.open_to_offers && active && !swapHead && (
              <p className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-sm font-semibold text-emerald-700 dark:text-emerald-400">
                <HandCoins className="size-3.5" /> Open to offers
              </p>
            )}
          </>
        )}
      </div>

      {collection.length > 0 && listing.type !== "part" && (
        <p className="mt-3 flex items-start gap-1.5 text-[15px]">
          <MapPin className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
          {collection.join(" · ")}
        </p>
      )}

      {keyFacts}
      {partFacts.length > 0 && <FactGrid facts={partFacts} />}

      {canAct && (
        <div ref={actionsRef} className="mt-4 space-y-2">
          <button
            type="button"
            onClick={onMessage}
            className="flex min-h-13 w-full items-center justify-center gap-2 rounded-full bg-primary py-3 text-[17px] font-semibold text-primary-foreground"
          >
            <MessageCircle className="size-5" aria-hidden />
            {messageLabel}
          </button>
          {swapAction ? (
            <div data-swap-action>{swapAction}</div>
          ) : auction && onBid ? (
            <button
              type="button"
              onClick={onBid}
              className="min-h-12 w-full rounded-full border-2 border-primary font-semibold text-primary"
            >
              Place a bid
            </button>
          ) : onOffer && listing.open_to_offers ? (
            <button
              type="button"
              onClick={onOffer}
              className="flex min-h-12 w-full items-center justify-center gap-2 rounded-full border-2 border-primary font-semibold text-primary"
            >
              <HandCoins className="size-5" aria-hidden />
              Make an offer
            </button>
          ) : null}
        </div>
      )}

      {listing.profiles && (
        <Link
          to="/u/$username"
          params={{ username: listing.profiles.username }}
          className="mt-4 flex items-center gap-3 rounded-2xl border border-border bg-card p-3"
        >
          <Avatar
            photoUrl={listing.profiles.avatar_url}
            fallback={listing.profiles.username}
            className="size-11"
          />
          <span className="min-w-0 flex-1">
            <span className="block text-xs text-muted-foreground">
              {listing.type === "car" && listing.open_to_swaps ? "Owner" : "Seller"} · private
            </span>
            <span className="flex items-center gap-1.5">
              <span className="truncate font-semibold">
                {displayUsernameWithoutAt(listing.profiles.username)}
              </span>
              {stats && stats.sold_listings > 0 && (
                <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-[11px] font-semibold text-muted-foreground">
                  {stats.sold_listings} sale{stats.sold_listings === 1 ? "" : "s"}
                </span>
              )}
            </span>
            <span className="flex items-center gap-1 text-sm text-muted-foreground">
              {stats && stats.reviews_count > 0 ? (
                <>
                  <Star className="size-3.5 text-amber-500" fill="currentColor" />
                  {Number(stats.rating_avg).toFixed(1)} · {stats.reviews_count} review
                  {stats.reviews_count === 1 ? "" : "s"}
                </>
              ) : (
                <>
                  <ShieldCheck className="size-3.5" /> New to selling on RevMate
                </>
              )}
            </span>
          </span>
          <span className="shrink-0 text-sm font-semibold text-primary">Profile</span>
        </Link>
      )}

      {canAct && (
        <div
          aria-hidden={!actionsGone}
          className={`fixed inset-x-0 bottom-0 z-50 border-t border-border bg-card/95 px-4 pt-2.5 shadow-[0_-6px_20px_rgba(0,0,0,0.08)] backdrop-blur transition-transform duration-200 supports-[backdrop-filter]:bg-card/85 ${
            actionsGone ? "translate-y-0" : "pointer-events-none translate-y-full"
          }`}
          style={{ paddingBottom: "max(env(safe-area-inset-bottom), 0.625rem)" }}
        >
          <div className="mx-auto flex max-w-3xl items-center gap-2">
            <div className="min-w-0 flex-1">
              <p className="truncate text-lg font-extrabold leading-tight tabular-nums">
                {swapHead ? swapHead.big : price}
              </p>
              <p className="truncate text-xs text-muted-foreground">{title}</p>
            </div>
            {secondary && (
              <button
                type="button"
                tabIndex={actionsGone ? 0 : -1}
                onClick={secondary.run}
                className="flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border-2 border-primary px-3.5 text-sm font-semibold text-primary"
              >
                <secondary.icon className="size-4" aria-hidden />
                {secondary.label}
              </button>
            )}
            <button
              type="button"
              tabIndex={actionsGone ? 0 : -1}
              onClick={onMessage}
              className="flex min-h-11 shrink-0 items-center gap-1.5 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground"
            >
              <MessageCircle className="size-4" aria-hidden />
              Message
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
