import { ContentStatsButton } from "@/components/ContentStatsButton";
import { SwapPanel } from "@/components/SwapBits";
import { ProposeSwapButton } from "@/components/ProposeSwap";
import { SuggestedSwaps } from "@/components/SuggestedSwaps";
import { SUGGESTED_SWAPS_ENABLED } from "@/lib/features";
import { FROM_SUGGESTED } from "@/lib/suggestedSwaps";
import { createFileRoute, Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  ArrowLeftRight,
  Eye,
  Flag,
  Heart,
  Loader2,
  MessageCircle,
  Pencil,
  Send,
  Settings2,
  Star,
  ThumbsDown,
  Users,
} from "lucide-react";
import { endListing, fetchListingById } from "@/lib/listings";
import {
  END_NOTE_MAX,
  endChoicesFor,
  recordEndReason,
  type EndChoice,
  type EndReasonId,
} from "@/lib/endReasons";
import {
  changeListingPrice,
  fetchMarketListings,
  fetchMyWatchlistIds,
  fetchPartners,
  formatPrice,
  hasRecentPriceDrop,
  isFeatured,
  recordListingView,
  rememberViewedListing,
  setListingFeatured,
  unwatchListing,
  useMarketplaceFeatures,
  watchListing,
  type MarketListing,
} from "@/lib/marketplace";
import { fetchOrCreateConversation, sendMessage } from "@/lib/messages";
import { reportSeller, SELLER_REPORT_REASONS, type SellerReportReason } from "@/lib/sellers";
import { carLabel, carPath } from "@/lib/cars";
import { Avatar } from "@/components/Avatar";
import { ListingGallery } from "@/components/ListingGallery";
import { ListingBusinessCard } from "@/components/ListingBusinessCard";
import { ListingSpecHighlights, ListingSpecSheet } from "@/components/ListingSpecSheet";
import {
  BuyerPickerDialog,
  CompareToggle,
  MotHistoryCard,
  OfferPanel,
  PartDetailsCard,
  RunningCostsCard,
  SellerTrust,
  SimilarListings,
} from "@/components/ListingDealPanels";
import { PriceGuideBadge } from "@/components/PriceGuideBadge";
import { ShareListingButton } from "@/components/ShareListingButton";
import { AdvertStrengthCard } from "@/components/AdvertStrengthCard";
import { CarCv } from "@/components/CarCv";
import { MoreLikeThisLink } from "@/components/MoreLikeThisLink";
import { BreakerParts } from "@/components/BreakerParts";
import { isBreaking } from "@/lib/breaking";
import { CarConditionBadge } from "@/components/CarCondition";
import { listingCondition } from "@/lib/carCondition";
import { AdminDailyFindButton } from "@/components/AdminDailyFind";
import { BuySafely } from "@/components/BuySafely";
import {
  fetchMyCurrentCars,
  fitsMyCar,
  priceGuide,
  similarListings,
  useMarketUpgradeFeature,
} from "@/lib/marketDeals";
import { displayUsername, displayUsernameWithoutAt } from "@/lib/usernames";
import { useAuth } from "@/hooks/useAuth";
import { AGE_LIMITS, useOldEnough } from "@/lib/legal";

import { absoluteUrl, breadcrumbs, pickShareImage, seo } from "@/lib/seo";
import { fetchListingSeo, type ListingSeo } from "@/lib/seoData";
import { CrawlableListing } from "@/components/CrawlableListings";
import { shareFacts, shareName, sharePriceLine, shareWants } from "@/lib/listingShare";
import { useAuthModal } from "@/hooks/useAuthModal";
import { advertResumePath, readThen, recordAdvertStep, type AdvertAction } from "@/lib/advertSteps";
import { TERMS_VERSION, useAccountConsents } from "@/lib/legal";
import { useProfile } from "@/hooks/useProfile";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { BoostListingCard } from "@/components/BoostListingCard";
import { AuctionPanel } from "@/components/AuctionPanel";
import { ListingSummary } from "@/components/ListingSummary";
import { CarDamageDisplay } from "@/components/CarDamageMap";
import { isAuction } from "@/lib/auctions";
import { usePaidReturn } from "@/hooks/usePaidReturn";
import { ListingDetailSkeleton } from "@/components/PageSkeletons";
import { useMinSkeleton } from "@/hooks/useMinSkeleton";

/** "2019 BMW 320i" from the garage car when there is one, else the advert title. */
function advertCarName(listing: {
  title: string;
  garage_cars?: { year: number | null; make: string; model: string } | null;
}): string {
  const g = listing.garage_cars;
  return g ? `${g.year ? `${g.year} ` : ""}${g.make} ${g.model}` : listing.title;
}

export const Route = createFileRoute("/marketplace/$listingId")({
  // Loaded on the server so shared links show the photo, price and car.
  loader: ({ params }) => fetchListingSeo(params.listingId),
  head: ({ params, loaderData }) => listingHead(params.listingId, loaderData ?? null),
  component: ListingDetailPage,
});

/**
 * Dealer windscreen price board: tall white number cards slotted into a dark
 * holder, flipping down one after another when the advert opens.
 */
function PriceTiles({ price }: { price: number | string | null | undefined }) {
  const chars =
    price == null
      ? Array.from("POA")
      : Array.from(
          `£${Number(price).toLocaleString("en-GB", { maximumFractionDigits: 0 })}`.replace(
            /,/g,
            "",
          ),
        );
  return (
    <div
      aria-label={
        price == null ? "Price on application" : `Price £${Number(price).toLocaleString("en-GB")}`
      }
      className="inline-flex gap-1 rounded-xl bg-gradient-to-b from-neutral-700 to-neutral-900 p-1.5 shadow-[0_6px_14px_rgba(0,0,0,0.35)] [perspective:600px] sm:gap-1.5 sm:p-2"
    >
      {chars.map((char, index) => (
        <span
          key={`${index}-${char}`}
          aria-hidden
          style={{ animationDelay: `${index * 90}ms` }}
          className="price-card relative flex h-[4.75rem] w-11 items-center justify-center overflow-hidden rounded-md bg-gradient-to-b from-white via-white to-neutral-200 text-neutral-950 shadow-[inset_0_-2px_0_rgba(0,0,0,0.12),0_1px_2px_rgba(0,0,0,0.4)] sm:h-24 sm:w-14"
        >
          <span className="inline-block origin-center scale-y-[1.3] text-[2.6rem] font-black leading-none tracking-tighter sm:text-[3.2rem]">
            {char}
          </span>
          {/* the split across the middle of a flip card */}
          <span className="absolute inset-x-0 top-1/2 h-px bg-black/15" />
        </span>
      ))}
    </div>
  );
}

function ListingDetailPage() {
  const { listingId } = Route.useParams();
  const seoListing = Route.useLoaderData();
  const { user, loading: authLoading } = useAuth();
  const oldEnoughToBuy = useOldEnough(AGE_LIMITS.selling);
  const { open: openAuthModal } = useAuthModal();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [manageOpen, setManageOpen] = useState(false);
  const [endingReason, setEndingReason] = useState<EndReasonId | null>(null);
  // "Something else": a short note first, then end.
  const [noteFor, setNoteFor] = useState<EndChoice | null>(null);
  const [endNote, setEndNote] = useState("");
  usePaidReturn("Payment done — your advert is featured.", [["listing"], ["listings"]]);
  const [messageOpen, setMessageOpen] = useState(false);
  const [messageBody, setMessageBody] = useState("");
  const [sendingMessage, setSendingMessage] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState<SellerReportReason>("scam");
  const [reportDetails, setReportDetails] = useState("");
  const [sendingReport, setSendingReport] = useState(false);
  const { data: listing, isLoading } = useQuery({
    queryKey: ["listing", listingId],
    queryFn: () => fetchListingById(listingId),
  });

  const market = useMarketplaceFeatures();
  const { isAdmin } = useProfile();
  const fromSuggested = useRouterState({
    select: (s) => new URLSearchParams(s.location.searchStr).get("from") === FROM_SUGGESTED,
  });
  // ?then=swap|offer|message: back here after joining, so reopen that form.
  const thenAction = useRouterState({ select: (s) => readThen(s.location.searchStr) });
  const [resume, setResume] = useState<AdvertAction | null>(null);
  const consentsState = useAccountConsents();
  const consentDone =
    !consentsState.isLoading &&
    (!consentsState.available ||
      (!!consentsState.consents?.birth_date &&
        consentsState.consents.terms_version === TERMS_VERSION));
  const watchKey = ["watchlist-ids", user?.id];
  const { data: watchIds } = useQuery({
    queryKey: watchKey,
    queryFn: () => fetchMyWatchlistIds(user!.id),
    enabled: market && !!user,
  });
  const [newPrice, setNewPrice] = useState("");
  const [savingPrice, setSavingPrice] = useState(false);
  const upgrade = useMarketUpgradeFeature();
  const [pickBuyerFor, setPickBuyerFor] = useState<string | null>(null);
  // Shared with the Buy & Sell grid (usually already cached) — powers the
  // price guide and "Similar for sale".
  const { data: marketListings } = useQuery({
    queryKey: ["listings", "market"],
    queryFn: fetchMarketListings,
    staleTime: 60_000,
  });
  const { data: partners } = useQuery({
    queryKey: ["marketplace-partners"],
    queryFn: () => fetchPartners(),
    enabled: market,
    staleTime: 10 * 60_000,
  });
  const { data: myCars } = useQuery({
    queryKey: ["my-current-cars", user?.id],
    queryFn: () => fetchMyCurrentCars(user!.id),
    enabled: !!user,
    staleTime: 5 * 60_000,
  });

  // Count the view (once a day per person) and remember it for
  // "Pick up where you left off" on the Buy & Sell page.
  const loadedId = listing?.id;
  useEffect(() => {
    if (!loadedId) return;
    rememberViewedListing(loadedId);
    if (market && user) void recordListingView(loadedId);
  }, [loadedId, market, user]);

  // Advert to offer counts (anonymous): someone else's advert was opened.
  const ownerId = listing?.user_id;
  const userId = user?.id;
  useEffect(() => {
    if (!loadedId || !ownerId || authLoading || userId === ownerId) return;
    recordAdvertStep(loadedId, "view");
  }, [loadedId, ownerId, authLoading, userId]);

  // Back after joining: once they're signed in and past the age/terms check,
  // reopen what they tapped, then tidy ?then= out of the address.
  useEffect(() => {
    if (!thenAction || !loadedId || !ownerId || authLoading || !userId || !consentDone) return;
    if (userId !== ownerId) {
      recordAdvertStep(loadedId, "back_after_join", thenAction);
      setResume(thenAction);
    }
    void navigate({
      to: "/marketplace/$listingId",
      params: { listingId: loadedId },
      replace: true,
    });
  }, [thenAction, loadedId, ownerId, authLoading, userId, consentDone, navigate]);

  // Reopening a message: the same first question as tapping Message.
  const resumeTitle = listing ? advertCarName(listing) : "";
  useEffect(() => {
    if (resume === "message" && oldEnoughToBuy) {
      setMessageBody(`Hi! Is the ${resumeTitle} still available?`);
      setMessageOpen(true);
    }
    if (resume === "offer") {
      window.setTimeout(
        () =>
          document
            .getElementById("make-offer")
            ?.scrollIntoView({ behavior: "smooth", block: "center" }),
        300,
      );
    }
  }, [resume, oldEnoughToBuy, resumeTitle]);

  /** Guests are asked to join first, then brought back to this advert with the form open. */
  function askToJoin(action: AdvertAction, reason: string) {
    if (!listing) return;
    recordAdvertStep(listing.id, "asked_to_join", action);
    openAuthModal(reason, advertResumePath(listing.id, action));
  }

  const showSkeleton = useMinSkeleton(isLoading);
  if (showSkeleton) {
    return (
      <>
        <CrawlableListing listing={seoListing ?? null} />
        <ListingDetailSkeleton />
      </>
    );
  }

  if (!listing) {
    // Just marked "Sold through RevMate": the advert is gone, but ask who bought it.
    if (pickBuyerFor) {
      return (
        <div className="mx-auto max-w-3xl px-4 pb-28 pt-4">
          <BuyerPickerDialog
            listingId={pickBuyerFor}
            open
            onDone={() => {
              setPickBuyerFor(null);
              navigate({ to: "/marketplace" });
            }}
          />
        </div>
      );
    }
    return (
      <div className="mx-auto max-w-3xl px-4 py-10">
        <h1 className="text-xl font-semibold">Listing not found</h1>
        <Link
          to="/marketplace"
          className="mt-2 inline-block text-sm text-muted-foreground underline"
        >
          Back to Buy & Sell
        </Link>
      </div>
    );
  }

  const isOwner = user?.id === listing.user_id;
  const watched = watchIds?.has(listing.id) ?? false;
  const asMarket = listing as unknown as MarketListing;
  const breaking = isBreaking(listing);
  const guide = listing.type === "car" ? priceGuide(asMarket, marketListings ?? []) : null;
  const similar = similarListings(asMarket, marketListings ?? []);
  const fits = fitsMyCar(asMarket, myCars);

  async function toggleWatch() {
    if (!listing) return;
    if (!user)
      return openAuthModal("Create a free account to watch listings and get price-drop alerts.");
    try {
      if (watched) await unwatchListing(listing.id, user.id);
      else {
        await watchListing(listing.id, user.id);
        toast.success("Watching — we'll tell you if the price drops");
      }
      queryClient.invalidateQueries({ queryKey: watchKey });
      queryClient.invalidateQueries({ queryKey: ["listing", listing.id] });
      queryClient.invalidateQueries({ queryKey: ["listings"] });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't update your watchlist");
    }
  }

  async function handleFeature(days: number | null) {
    if (!listing) return;
    try {
      await setListingFeatured(listing.id, days);
      toast.success(days ? `Featured for ${days} days` : "No longer featured");
      queryClient.invalidateQueries({ queryKey: ["listing", listing.id] });
      queryClient.invalidateQueries({ queryKey: ["listings"] });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't change Featured");
    }
  }

  async function handleChangePrice(e: React.FormEvent) {
    e.preventDefault();
    if (!listing) return;
    const value =
      newPrice.trim() === "" ? null : Math.round(Number(newPrice.replace(/[£,\s]/g, "")));
    if (value !== null && (!Number.isFinite(value) || value < 0)) {
      toast.error("Enter a price in pounds, or leave it blank for POA.");
      return;
    }
    setSavingPrice(true);
    try {
      await changeListingPrice(listing.id, value);
      toast.success(
        value !== null && listing.price != null && value < Number(listing.price)
          ? "Price dropped — watchers have been told"
          : "Price updated",
      );
      setNewPrice("");
      queryClient.invalidateQueries({ queryKey: ["listing", listing.id] });
      queryClient.invalidateQueries({ queryKey: ["listings"] });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't change the price");
    } finally {
      setSavingPrice(false);
    }
  }

  const carName = advertCarName(listing);

  const QUICK_QUESTIONS = [
    `Hi! Is the ${carName} still available?`,
    `What's the lowest you'd take for the ${carName}?`,
    `Can I come and view the ${carName} this week?`,
    `Has the ${carName} got full service history?`,
  ];

  function openMessageDialog() {
    recordAdvertStep(listing!.id, "tap", "message");
    if (!user) {
      askToJoin("message", "Create a free account to message the seller.");
      return;
    }
    if (!oldEnoughToBuy) {
      toast.error(
        `Buying and selling on RevMate is for people aged ${AGE_LIMITS.selling} and over.`,
      );
      return;
    }
    setMessageBody(QUICK_QUESTIONS[0]!);
    setMessageOpen(true);
  }

  async function handleSendMessage() {
    if (!user || !listing?.profiles || !messageBody.trim() || sendingMessage) return;
    setSendingMessage(true);
    try {
      const conversationId = await fetchOrCreateConversation(user.id, listing.user_id);
      await sendMessage(conversationId, user.id, messageBody.trim());
      await queryClient.invalidateQueries({ queryKey: ["conversations", user.id] });
      toast.success("Message sent to the seller");
      recordAdvertStep(listing.id, "sent", "message");
      setMessageOpen(false);
      navigate({
        to: "/messages/$username",
        params: { username: listing.profiles.username },
      });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't send your message");
    } finally {
      setSendingMessage(false);
    }
  }

  function openReportDialog() {
    if (!user) {
      openAuthModal("Create a free account to report a seller.");
      return;
    }
    setReportReason("scam");
    setReportDetails("");
    setReportOpen(true);
  }

  async function handleSendReport() {
    if (!user || !listing || sendingReport) return;
    setSendingReport(true);
    try {
      await reportSeller({
        listingId: listing.id,
        sellerId: listing.user_id,
        reporterId: user.id,
        reason: reportReason,
        details: reportDetails,
      });
      toast.success("Report sent. Our team will take a look.");
      setReportOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't send your report");
    } finally {
      setSendingReport(false);
    }
  }

  async function handleEndListing(choice: EndChoice) {
    if (!user || !listing || endingReason) return;
    if (choice.note && noteFor?.id !== choice.id) {
      setNoteFor(choice);
      return;
    }
    const swapped = !!choice.swapped;
    const reason = choice.status;
    setEndingReason(choice.id);
    try {
      const warnings = await endListing({
        listingId: listing.id,
        userId: user.id,
        garageCarId: listing.garage_car_id,
        reason,
        swapped,
      });
      // Saved privately for admins; never stops the advert ending.
      await recordEndReason(listing.id, choice.id, choice.note ? endNote : undefined);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["listings"] }),
        queryClient.invalidateQueries({ queryKey: ["listing", listing.id] }),
        queryClient.invalidateQueries({ queryKey: ["feed"] }),
        queryClient.invalidateQueries({ queryKey: ["garage"] }),
        queryClient.invalidateQueries({ queryKey: ["garage-car-listing"] }),
      ]);
      toast.success(
        swapped
          ? listing.garage_car_id
            ? "Marked as swapped. The car is now in Previously owned."
            : "Marked as swapped"
          : reason === "sold_revmate"
            ? "Marked as sold through RevMate"
            : reason === "sold_elsewhere"
              ? "Marked as sold elsewhere"
              : choice.id === "break"
                ? "Advert taken down. We'll remind you to relist in a week."
                : "Advert removed from sale",
      );
      setNoteFor(null);
      setEndNote("");
      warnings.forEach((warning) => toast.warning(warning));
      setManageOpen(false);
      if (reason === "sold_revmate" && upgrade) setPickBuyerFor(listing.id);
      else navigate({ to: "/marketplace" });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't end this advert");
    } finally {
      setEndingReason(null);
    }
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          to="/marketplace"
          className="whitespace-nowrap text-sm text-muted-foreground hover:text-foreground"
        >
          ← Back to Buy & Sell
        </Link>
        {isOwner && (
          <div className="flex gap-2">
            <Link
              to="/marketplace/$listingId/edit"
              params={{ listingId: listing.id }}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md bg-primary px-3 py-1.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
            >
              <Pencil className="size-4" />
              Edit advert
            </Link>
            <ContentStatsButton
              kind="listing"
              id={listing.id}
              title={carName}
              known={{ views: listing.views_count, saves: listing.saves_count }}
              isSwap={!!listing.open_to_swaps}
              label
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-input px-3 py-1.5 text-sm font-medium hover:bg-accent"
            />
            {listing.type === "car" &&
              !listing.open_to_swaps &&
              !isAuction(listing) &&
              !breaking && (
                <Link
                  to="/marketplace/$listingId/edit"
                  params={{ listingId: listing.id }}
                  search={{ swap: true }}
                  className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-input px-3 py-1.5 text-sm font-medium hover:bg-accent"
                >
                  <ArrowLeftRight className="size-4" />
                  Make swap
                </Link>
              )}
            <button
              type="button"
              onClick={() => setManageOpen(true)}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-input px-3 py-1.5 text-sm font-medium hover:bg-accent"
            >
              <Settings2 className="size-4" />
              Sold / remove
            </button>
          </div>
        )}
      </div>

      <ListingGallery
        photos={listing.photos}
        title={carName}
        watchCount={market ? listing.saves_count : 0}
        watched={watched}
        onWatch={market && !isOwner ? () => void toggleWatch() : undefined}
      />

      {(() => {
        const condition = breaking ? null : listingCondition(listing);
        return condition ? (
          <CarConditionBadge condition={condition} size="lg" className="mt-3" />
        ) : null;
      })()}

      <ListingSummary
        listing={listing}
        title={carName}
        headline={listing.headline}
        isOwner={isOwner}
        keyFacts={listing.type === "car" ? <ListingSpecHighlights specs={listing} /> : undefined}
        swapAction={
          listing.type === "car" &&
          listing.open_to_swaps &&
          !isOwner &&
          listing.status === "active" ? (
            <ProposeSwapButton
              fromSuggested={fromSuggested}
              listingId={listing.id}
              userId={user?.id ?? null}
              autoOpen={resume === "swap"}
              onTap={() => recordAdvertStep(listing.id, "tap", "swap")}
              onSent={() => recordAdvertStep(listing.id, "sent", "swap")}
              onNeedSignIn={() => askToJoin("swap", "Create a free account to propose a swap.")}
            />
          ) : undefined
        }
        priceDropText={
          hasRecentPriceDrop(listing) ? (
            <p className="mt-1">
              <span className="text-muted-foreground line-through">
                {formatPrice(listing.previous_price)}
              </span>{" "}
              <span className="font-bold text-red-600">
                Save {formatPrice(Number(listing.previous_price) - Number(listing.price))}
              </span>
            </p>
          ) : null
        }
        onMessage={openMessageDialog}
        onBid={() => {
          if (!user) return openAuthModal("Create a free account to bid.");
          document
            .getElementById("auction-panel")
            ?.scrollIntoView({ behavior: "smooth", block: "center" });
          window.setTimeout(() => document.getElementById("bid-input")?.focus(), 400);
        }}
        onOffer={
          upgrade
            ? () => {
                recordAdvertStep(listing.id, "tap", "offer");
                if (!user) return askToJoin("offer", "Create a free account to make an offer.");
                const panel = document.getElementById("make-offer");
                panel?.scrollIntoView({ behavior: "smooth", block: "center" });
                panel?.querySelector("button")?.click();
              }
            : undefined
        }
      />

      {fits && !isOwner && (
        <p className="mt-3 inline-flex items-center rounded-full bg-sky-600 px-3 py-1 text-xs font-bold text-white">
          Fits your {fits.nickname}
        </p>
      )}
      {guide && !breaking && <PriceGuideBadge guide={guide} price={listing.price} />}

      {breaking && (
        <BreakerParts
          listingId={listing.id}
          isOwner={isOwner}
          active={listing.status === "active"}
          onAsk={(text) => {
            openMessageDialog();
            setMessageBody(text);
          }}
        />
      )}

      <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        {market && listing.views_count > 0 && (
          <span className="flex items-center gap-1">
            <Eye className="size-3.5" /> {listing.views_count} views
          </span>
        )}
        {listing.type === "car" && (
          <span className="ml-auto">
            <CompareToggle listingId={listing.id} />
          </span>
        )}
      </div>
      {market && isAdmin && (
        <div className="mt-3 flex flex-wrap items-center gap-2 rounded-lg border border-amber-400/50 bg-amber-400/10 p-2 text-xs">
          <span className="font-semibold">Admin · Featured:</span>
          {isFeatured(listing) ? (
            <>
              <span>until {new Date(listing.featured_until!).toLocaleDateString("en-GB")}</span>
              <button type="button" onClick={() => void handleFeature(null)} className="underline">
                Remove
              </button>
            </>
          ) : (
            [7, 14, 30].map((days) => (
              <button
                key={days}
                type="button"
                onClick={() => void handleFeature(days)}
                className="rounded-full border border-amber-500/60 px-2 py-0.5 font-semibold hover:bg-amber-400/20"
              >
                {days} days
              </button>
            ))
          )}
        </div>
      )}
      {isAdmin && listing.status === "active" && <AdminDailyFindButton listingId={listing.id} />}
      {isOwner && <AdvertStrengthCard listing={asMarket} />}
      {isAuction(listing) && <AuctionPanel listing={listing} isOwner={isOwner} compact />}
      {isOwner && <BoostListingCard listingId={listing.id} status={listing.status} />}
      {isOwner && isFeatured(listing) && (
        <p className="mt-3 flex items-center gap-1.5 text-sm font-medium text-amber-600">
          <Star className="size-4" fill="currentColor" /> Featured — pinned to the top of Buy & Sell
        </p>
      )}

      {listing.show_car_stats && listing.garage_cars && (
        <div className="mt-3 flex items-center gap-4 rounded-md bg-muted px-4 py-3 text-sm text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <Heart className="size-4" />
            {listing.garage_cars.likes_count}
          </span>
          <span className="flex items-center gap-1.5">
            <ThumbsDown className="size-4" />
            {listing.garage_cars.dislikes_count}
          </span>
          <span className="flex items-center gap-1.5">
            <Users className="size-4" />
            {listing.garage_cars.followers_count}
          </span>
        </div>
      )}

      {listing.description && (
        <section className="mt-6 rounded-xl border border-border bg-card p-4 sm:p-5">
          <h2 className="text-lg font-semibold">Description</h2>
          <p className="mt-3 whitespace-pre-wrap break-words text-[15px] leading-relaxed">
            {listing.description}
          </p>
        </section>
      )}

      {listing.type === "car" && !breaking && (
        <CarCv
          listingId={listing.id}
          knownIssues={(listing as { known_issues?: string | null }).known_issues}
          recentWork={(listing as { recent_work?: string | null }).recent_work}
          isOwner={isOwner && listing.status === "active"}
        />
      )}

      {listing.type === "car" && !breaking && <CarDamageDisplay value={listing.damage_marks} />}

      {listing.open_to_swaps && listing.swap_wanted && (
        <div className="mt-6">
          <SwapPanel
            offered={`${carName} ${listing.headline ?? ""} ${listing.description ?? ""}`}
            wanted={listing.swap_wanted}
          />
          {user && listing.user_id === user.id && (
            <Link to="/deals" className="mt-3 block text-center text-sm font-semibold text-primary">
              See swap proposals
            </Link>
          )}
        </div>
      )}

      {isOwner &&
        (SUGGESTED_SWAPS_ENABLED || isAdmin) &&
        listing.type === "car" &&
        listing.open_to_swaps &&
        listing.status === "active" && (
          <SuggestedSwaps listingId={listing.id} swapWanted={listing.swap_wanted} />
        )}

      {upgrade && listing.type === "part" && <PartDetailsCard listing={listing} />}

      {listing.business_id && <ListingBusinessCard businessId={listing.business_id} />}

      {listing.type === "car" && <ListingSpecSheet specs={listing} />}
      {listing.type === "car" && <MotHistoryCard />}
      {upgrade && listing.type === "car" && (
        <RunningCostsCard listing={listing} partners={partners} />
      )}

      {upgrade && isOwner && (
        <OfferPanel
          listing={listing}
          userId={user?.id ?? null}
          isOwner
          onNeedAccount={() => undefined}
          onMessage={() => undefined}
        />
      )}

      {listing.cars && (
        <Link
          {...carPath(listing.cars)}
          className="mt-4 inline-block text-sm text-primary underline"
        >
          View {carLabel(listing.cars)} specs & common faults
        </Link>
      )}

      {!isOwner && listing.status === "active" && (
        <BuySafely isCar={listing.type === "car" && !breaking} />
      )}
      {listing.type === "car" && <MoreLikeThisLink listing={listing} />}

      {listing.profiles && (
        <div className="mt-6 rounded-2xl border border-border p-3">
          {upgrade && <SellerTrust sellerId={listing.user_id} />}
          {!isOwner && listing.status === "active" && (
            <div className="mt-3">
              <ShareListingButton
                listingId={listing.id}
                title={carName}
                className="w-full border border-input hover:bg-accent"
              />
            </div>
          )}
          {isOwner && (
            <p className="mt-3 text-xs text-muted-foreground">
              Share this advert to reach more buyers:
            </p>
          )}
          {isOwner && (
            <ShareListingButton
              listingId={listing.id}
              title={carName}
              className="mt-1.5 w-full border border-input hover:bg-accent"
            />
          )}
          {upgrade && !isOwner && listing.status === "active" && !breaking && (
            <div className="mt-3" id="make-offer">
              <OfferPanel
                listing={listing}
                userId={user?.id ?? null}
                isOwner={false}
                autoOpen={resume === "offer"}
                onTap={() => recordAdvertStep(listing.id, "tap", "offer")}
                onSent={() => recordAdvertStep(listing.id, "sent", "offer")}
                onNeedAccount={() => askToJoin("offer", "Create a free account to make an offer.")}
                onMessage={(text) => {
                  setMessageBody(text);
                  setMessageOpen(true);
                }}
              />
            </div>
          )}
          {!isOwner && listing.status === "active" && (
            <button
              type="button"
              onClick={openReportDialog}
              className="mt-2 flex w-full items-center justify-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-destructive"
            >
              <Flag className="size-3.5" />
              Report this advert or seller
            </button>
          )}
        </div>
      )}

      <SimilarListings listings={similar} />

      {pickBuyerFor && (
        <BuyerPickerDialog
          listingId={pickBuyerFor}
          open
          onDone={() => {
            setPickBuyerFor(null);
            navigate({ to: "/marketplace" });
          }}
        />
      )}

      <Dialog open={messageOpen} onOpenChange={(open) => !sendingMessage && setMessageOpen(open)}>
        <DialogContent className="max-w-[calc(100%-2rem)] sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              Message {displayUsernameWithoutAt(listing.profiles?.username ?? "")}
            </DialogTitle>
            <DialogDescription>
              Pick a question or write your own about the {carName}.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-wrap gap-2">
            {QUICK_QUESTIONS.map((question) => (
              <button
                key={question}
                type="button"
                onClick={() => setMessageBody(question)}
                className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                  messageBody === question
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-input bg-background hover:bg-accent"
                }`}
              >
                {question}
              </button>
            ))}
          </div>
          <textarea
            value={messageBody}
            onChange={(e) => setMessageBody(e.target.value)}
            rows={4}
            maxLength={5000}
            placeholder="Write your message…"
            className="w-full resize-none rounded-md border border-input bg-background px-3 py-2 text-sm"
          />
          <button
            type="button"
            onClick={() => void handleSendMessage()}
            disabled={sendingMessage || !messageBody.trim()}
            className="flex w-full items-center justify-center gap-2 rounded-md bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
          >
            {sendingMessage ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Send className="size-4" />
            )}
            {sendingMessage ? "Sending…" : "Send message"}
          </button>
        </DialogContent>
      </Dialog>

      <Dialog open={reportOpen} onOpenChange={(open) => !sendingReport && setReportOpen(open)}>
        <DialogContent className="max-w-[calc(100%-2rem)] sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Report this seller</DialogTitle>
            <DialogDescription>
              Tell us what's wrong with this advert. Reports are reviewed by the RevMate team.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-2">
            {(Object.entries(SELLER_REPORT_REASONS) as [SellerReportReason, string][]).map(
              ([value, label]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setReportReason(value)}
                  className={`rounded-lg border px-3 py-2.5 text-left text-sm font-medium transition-colors ${
                    reportReason === value
                      ? "border-primary bg-primary/5 text-foreground"
                      : "border-border hover:bg-accent"
                  }`}
                >
                  {label}
                </button>
              ),
            )}
          </div>
          <textarea
            value={reportDetails}
            onChange={(e) => setReportDetails(e.target.value)}
            rows={3}
            maxLength={1000}
            placeholder="Add any details (optional)…"
            className="w-full resize-none rounded-md border border-input bg-background px-3 py-2 text-sm"
          />
          <button
            type="button"
            onClick={() => void handleSendReport()}
            disabled={sendingReport}
            className="flex w-full items-center justify-center gap-2 rounded-md bg-destructive px-4 py-2.5 text-sm font-medium text-destructive-foreground hover:bg-destructive/90 disabled:opacity-50"
          >
            {sendingReport ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Flag className="size-4" />
            )}
            {sendingReport ? "Sending…" : "Send report"}
          </button>
        </DialogContent>
      </Dialog>

      <Dialog
        open={manageOpen}
        onOpenChange={(open) => {
          if (endingReason) return;
          setManageOpen(open);
          if (!open) setNoteFor(null);
        }}
      >
        <DialogContent className="max-w-[calc(100%-2rem)] grid-cols-[minmax(0,1fr)] sm:max-w-md">
          <form onSubmit={handleChangePrice} className="space-y-2 border-b border-border pb-4">
            <p className="text-sm font-semibold">Change price</p>
            <div className="flex gap-2">
              <input
                value={newPrice}
                onChange={(e) => setNewPrice(e.target.value)}
                inputMode="numeric"
                placeholder={
                  listing.price != null ? `Now ${formatPrice(listing.price)}` : "e.g. 12500"
                }
                className="min-w-0 flex-1 rounded-md border border-input bg-background px-3 py-2 text-sm"
              />
              <button
                disabled={savingPrice}
                className="rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-50"
              >
                {savingPrice ? "Saving…" : "Save"}
              </button>
            </div>
            <p className="text-xs text-muted-foreground">
              Lower it and it shows as a price drop, and everyone watching gets an alert.
            </p>
          </form>
          <DialogHeader>
            <DialogTitle>End this advert</DialogTitle>
            <DialogDescription>
              Why is it coming down? One tap. Only the RevMate team sees this.
            </DialogDescription>
          </DialogHeader>
          {noteFor ? (
            <form
              className="grid gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                void handleEndListing(noteFor);
              }}
            >
              <label className="text-sm font-semibold" htmlFor="end-note">
                What happened? (optional)
              </label>
              <textarea
                id="end-note"
                value={endNote}
                onChange={(e) => setEndNote(e.target.value)}
                maxLength={END_NOTE_MAX}
                rows={3}
                placeholder="e.g. Moving abroad, car needs work first…"
                className="w-full resize-none rounded-lg border border-input bg-background px-3 py-2 text-sm"
              />
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setNoteFor(null)}
                  disabled={endingReason !== null}
                  className="min-h-11 rounded-lg border border-border text-sm font-semibold disabled:opacity-50"
                >
                  Back
                </button>
                <button
                  type="submit"
                  disabled={endingReason !== null}
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-primary text-sm font-semibold text-primary-foreground disabled:opacity-50"
                >
                  {endingReason && <Loader2 className="size-4 animate-spin" />}
                  End advert
                </button>
              </div>
            </form>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              {endChoicesFor(listing).map((choice) => (
                <button
                  key={choice.id}
                  type="button"
                  onClick={() => void handleEndListing(choice)}
                  disabled={endingReason !== null}
                  className="flex min-h-[72px] flex-col items-start justify-center gap-0.5 rounded-xl border border-border px-3 py-2.5 text-left hover:bg-accent disabled:opacity-50"
                >
                  <span className="flex w-full items-center gap-1.5 text-sm font-semibold leading-tight">
                    <span className="min-w-0 flex-1">{choice.title}</span>
                    {endingReason === choice.id && (
                      <Loader2 className="size-4 shrink-0 animate-spin" />
                    )}
                  </span>
                  <span className="text-xs leading-snug text-muted-foreground">{choice.hint}</span>
                </button>
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function listingHead(listingId: string, listing: ListingSeo | null) {
  const path = `/marketplace/${listingId}`;
  if (!listing) {
    return seo({
      title: "Listing not available — RevMate",
      description: "This listing has sold or been removed. Browse more cars and parts on RevMate.",
      path,
      noindex: true,
    });
  }
  const car = listing.car;
  // What Facebook and WhatsApp show: "2011 Audi A5 · £4,000 or swap", the
  // first photo, then miles, area and what they'd swap for.
  const isCarAdvert = listing.type === "car";
  const shareable = { ...listing, year: listing.year ?? car?.year ?? null };
  const title = isCarAdvert
    ? `${shareName(shareable)} · ${sharePriceLine(shareable)} — RevMate`
    : `${listing.price != null ? `${formatPrice(listing.price)} · ` : ""}${listing.title} — RevMate`;
  const wants = isCarAdvert ? shareWants(shareable) : null;
  const description = [
    [shareFacts(shareable), wants ? `Would swap for: ${wants}` : null].filter(Boolean).join(". ") ||
      null,
    listing.headline || listing.description,
    `${listing.open_to_swaps ? "Open to car swaps" : "For sale"} on RevMate${listing.seller ? ` by ${displayUsername(listing.seller)}` : ""}. Message the owner free in the app.`,
  ]
    .filter(Boolean)
    .join(" ");
  const images = listing.photos.filter((url) => pickShareImage(url));
  const url = absoluteUrl(path);
  const isCar = listing.type === "car";
  const product = {
    "@context": "https://schema.org",
    "@type": isCar ? ["Product", "Car"] : "Product",
    name: listing.title,
    description: listing.description || listing.headline || listing.title,
    ...(images.length ? { image: images } : {}),
    url,
    ...(car ? { brand: { "@type": "Brand", name: car.make }, model: car.model } : {}),
    ...(isCar && car?.year ? { vehicleModelDate: String(car.year) } : {}),
    ...(isCar && listing.mileage != null
      ? {
          mileageFromOdometer: {
            "@type": "QuantitativeValue",
            value: listing.mileage,
            unitCode: "SMI",
          },
        }
      : {}),
    ...(listing.price != null && !listing.open_to_swaps
      ? {
          offers: {
            "@type": "Offer",
            price: Number(listing.price),
            priceCurrency: "GBP",
            availability: "https://schema.org/InStock",
            itemCondition: "https://schema.org/UsedCondition",
            url,
            ...(listing.seller
              ? { seller: { "@type": "Person", name: displayUsername(listing.seller) } }
              : {}),
          },
        }
      : {}),
  };
  return seo({
    title,
    description,
    path,
    image: images[0] ?? null,
    imageAlt: listing.title,
    type: "product",
    extraMeta:
      listing.price != null && !listing.open_to_swaps
        ? [
            { property: "product:price:amount", content: String(Number(listing.price)) },
            { property: "product:price:currency", content: "GBP" },
            { property: "product:availability", content: "in stock" },
            { property: "product:condition", content: "used" },
          ]
        : [],
    jsonLd: [
      product,
      breadcrumbs([
        { name: "Buy & Sell", path: "/marketplace" },
        { name: listing.title, path },
      ]),
    ],
  });
}
