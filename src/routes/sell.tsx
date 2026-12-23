import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { useMarketplaceFeatures } from "@/lib/marketplace";
import { Car, ChevronRight, Loader2, Package, PlusCircle, Sparkles, Upload, X } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { VehicleSpecsFields } from "@/components/VehicleSpecsFields";
import { EMPTY_SPECS, useListingDetailsFeature, type ListingSpecs } from "@/lib/vehicleSpecs";
import { AGE_LIMITS, useOldEnough } from "@/lib/legal";
import { AgeLimitNotice } from "@/components/AgeLimitNotice";
import { useAuthModal } from "@/hooks/useAuthModal";
import { CarPicker } from "@/components/CarPicker";
import { Avatar } from "@/components/Avatar";
import { CarLogo } from "@/components/CarLogo";
import { fetchCarPhotos } from "@/lib/garage";
import {
  createListing,
  fetchMySellableGarageCars,
  MAX_CAR_LISTING_PHOTOS,
  MIN_CAR_LISTING_PHOTOS,
  RECOMMENDED_CAR_LISTING_PHOTOS,
} from "@/lib/listings";
import { createPost, attachImagesToPost } from "@/lib/posts";
import { uploadImage, validateImageFile } from "@/lib/uploads";
import {
  EMPTY_PART_DETAILS,
  EMPTY_RUNNING_COSTS,
  listingQuality,
  useMarketUpgradeFeature,
  type PartDetails,
  type PlaceFix,
  type RunningCosts,
} from "@/lib/marketDeals";
import {
  ListingQualityMeter,
  LocationField,
  PartDetailsFields,
  RunningCostFields,
} from "@/components/SellExtras";
import { useMyPlace } from "@/lib/myArea";
import { fetchGarageFill, mergeEmpty } from "@/lib/garageAutofill";
import { AutoFilledNote } from "@/components/AutoFilledNote";
import { AuctionChoiceFields } from "@/components/AuctionFields";
import { auctionInsert, setReserve, useAuctionsFeature, type AuctionChoice } from "@/lib/auctions";
import { SwapFields } from "@/components/SwapBits";
import { IntentPicker } from "@/components/DealIntentBits";
import { intentFields, type DealIntent } from "@/lib/dealIntent";
import { SwapAdvertWizard } from "@/components/SwapAdvertWizard";
import { PasteAdvertBox } from "@/components/PasteAdvertBox";
import type { PastedAdvert } from "@/lib/advertPaste";
import { CarDamageEditor } from "@/components/CarDamageMap";
import { CarConditionPicker } from "@/components/CarCondition";
import type { CarCondition } from "@/lib/carCondition";
import type { DamageMark } from "@/lib/carDamage";
import { appendSwapTags, EMPTY_SWAP, swapFields, type SwapDetails } from "@/lib/swaps";

/** Starts the advert's location from the member's private area (they can change it). */
function usePrefillPlace(
  place: PlaceFix | null,
  setPlace: (p: PlaceFix) => void,
  area: string,
  setArea: (a: string) => void,
) {
  const myPlace = useMyPlace();
  useEffect(() => {
    if (!myPlace || place) return;
    setPlace(myPlace);
    if (!area && myPlace.town) setArea(myPlace.town);
    // Only when the member's area first loads.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [myPlace]);
}

export const Route = createFileRoute("/sell")({
  validateSearch: (search: Record<string, unknown>) => ({
    ...(search["swap"] === true || search["swap"] === "true" ? { swap: true as const } : {}),
    // revmate.co.uk/sell-free is about cars, so it skips "What are you selling?".
    ...(search["car"] === true || search["car"] === "true" ? { car: true as const } : {}),
    // revmate.co.uk/go/parts opens straight on the parts form.
    ...(search["part"] === true || search["part"] === "true" ? { part: true as const } : {}),
    garageCarId:
      typeof search["garageCarId"] === "string" ? (search["garageCarId"] as string) : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Sell a car or part — RevMate" },
      {
        name: "description",
        content: "List a car straight from your garage, or list a part for sale.",
      },
      { property: "og:title", content: "Sell a car or part — RevMate" },
      {
        property: "og:description",
        content: "List a car straight from your garage, or list a part for sale.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: SellPage,
});

// The photo guide: the shots buyers expect, in the order they look for them.
const RECOMMENDED_SHOTS = [
  { title: "Front ¾", hint: "Your cover photo" },
  { title: "Rear ¾", hint: "Opposite corner" },
  { title: "Both sides", hint: "Straight on" },
  { title: "Interior", hint: "Dash & seats" },
  { title: "Mileage", hint: "Dashboard on" },
  { title: "Engine bay", hint: "Clean, in daylight" },
  { title: "Tyres", hint: "Show the tread" },
  { title: "Any wear", hint: "Honesty sells" },
];

function PhotoGuide({ count }: { count: number }) {
  return (
    <ol className="grid grid-cols-4 gap-1.5">
      {RECOMMENDED_SHOTS.map((shot, i) => {
        const done = i < count;
        return (
          <li
            key={shot.title}
            className={`rounded-md border px-1.5 py-1.5 text-center ${done ? "border-emerald-500/50 bg-emerald-500/10" : "border-dashed border-border"}`}
          >
            <span className="block text-[11px] font-semibold leading-tight">
              {i + 1}. {shot.title}
            </span>
            <span className="block text-[10px] leading-tight text-muted-foreground">
              {shot.hint}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function specsFilledCount(specs: ListingSpecs) {
  return Object.values(specs).filter((v) => v !== null && v !== "").length;
}

function SellPage() {
  const { user } = useAuth();
  const { open: openAuthModal } = useAuthModal();
  const navigate = useNavigate();
  const search = Route.useSearch();
  const [mode, setMode] = useState<"choose" | "car" | "other">(
    search.swap || search.car ? "car" : search.part ? "other" : "choose",
  );
  const oldEnough = useOldEnough(AGE_LIMITS.selling);

  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-10 text-center">
        <h1 className="text-2xl font-semibold tracking-tight">
          {search.swap ? "Post a car swap" : "Sell on RevMate"}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Create a free account, then post your advert. It takes about 2 minutes.
        </p>
        <button
          onClick={() => openAuthModal("Create a free account to sell on RevMate.")}
          className="mt-4 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
        >
          Sign up
        </button>
      </div>
    );
  }

  if (!oldEnough) return <AgeLimitNotice years={AGE_LIMITS.selling} feature="Selling" />;

  if (search.swap)
    return <SwapAdvertWizard userId={user.id} presetGarageCarId={search.garageCarId} />;

  if (mode === "choose" && !search.garageCarId) {
    return (
      <div className="mx-auto max-w-xl px-4 py-10">
        <h1 className="text-2xl font-semibold tracking-tight">Create a listing</h1>
        <p className="mt-1 text-sm text-muted-foreground">What are you selling?</p>
        <div className="mt-6 space-y-3">
          {[
            {
              mode: "car" as const,
              icon: Car,
              colour: "bg-[#007aff]",
              title: "A car",
              hint: "From your garage, or type it in. About 2 minutes",
            },
            {
              mode: "other" as const,
              icon: Package,
              colour: "bg-[#ff9500]",
              title: "Something else",
              hint: "Parts, mods and other items",
            },
          ].map((o) => (
            <button
              key={o.mode}
              type="button"
              onClick={() => setMode(o.mode)}
              className="flex w-full items-center gap-4 rounded-2xl bg-card p-4 text-left active:scale-[0.99]"
            >
              <span
                className={`app-icon flex size-12 shrink-0 items-center justify-center rounded-full text-white ${o.colour}`}
              >
                <o.icon className="size-6" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">{o.title}</span>
                <span className="block text-sm text-muted-foreground">{o.hint}</span>
              </span>
              <ChevronRight className="size-5 shrink-0 text-muted-foreground" />
            </button>
          ))}
        </div>
      </div>
    );
  }

  if (mode === "other") {
    return (
      <SellSomethingElseForm
        onBack={() => setMode("choose")}
        userId={user.id}
        navigate={navigate}
      />
    );
  }

  return (
    <SellCarForm
      userId={user.id}
      presetGarageCarId={search.garageCarId}
      swapMode={search.swap === true}
      onBack={() => (search.swap ? void navigate({ to: "/swaps" }) : setMode("choose"))}
      navigate={navigate}
    />
  );
}

/** Tells the member what the pasted advert filled in. */
function announcePasteFill(filled: number, advert: PastedAdvert) {
  if (filled === 0) toast("Nothing new to fill in — check the fields below.");
  else
    toast.success(
      `Filled in ${filled} ${filled === 1 ? "field" : "fields"}. Check them before posting.`,
    );
  if (advert.removedContacts > 0)
    toast("We took out phone numbers and emails — buyers message you on RevMate.");
}

function SellCarForm({
  userId,
  presetGarageCarId,
  swapMode,
  onBack,
  navigate,
}: {
  userId: string;
  presetGarageCarId: string | undefined;
  swapMode: boolean;
  onBack: () => void;
  navigate: ReturnType<typeof useNavigate>;
}) {
  const { data: cars, isLoading } = useQuery({
    queryKey: ["my-sellable-garage-cars", userId],
    queryFn: () => fetchMySellableGarageCars(userId),
  });
  const [garageCarId, setGarageCarId] = useState(presetGarageCarId ?? "");
  const [quickSell, setQuickSell] = useState<boolean | null>(null);
  const selectedCar = cars?.find((c) => c.id === garageCarId);

  const { data: existingPhotos } = useQuery({
    queryKey: ["garage-car-photos", garageCarId],
    enabled: !!garageCarId,
    queryFn: () => fetchCarPhotos(garageCarId),
  });

  const [selectedPhotos, setSelectedPhotos] = useState<string[]>([]);
  const [uploadedPhotos, setUploadedPhotos] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [price, setPrice] = useState("");
  const auctionsOn = useAuctionsFeature();
  const [auctionChoice, setAuctionChoice] = useState<AuctionChoice>({
    format: "fixed",
    days: 7,
    reserve: "",
  });
  const asAuction = auctionsOn && auctionChoice.format === "auction";
  const [mileage, setMileage] = useState("");
  const [headline, setHeadline] = useState("");
  const [area, setArea] = useState("");
  const market = useMarketplaceFeatures();
  const [description, setDescription] = useState("");
  const [showCarStats, setShowCarStats] = useState(true);
  const detailsOn = useListingDetailsFeature();
  const [specs, setSpecs] = useState<ListingSpecs>(EMPTY_SPECS);
  const [pushToFeed, setPushToFeed] = useState(true);
  const [autoFilled, setAutoFilled] = useState(0);
  const upgrade = useMarketUpgradeFeature();
  const [place, setPlace] = useState<PlaceFix | null>(null);
  usePrefillPlace(place, setPlace, area, setArea);
  const [costs, setCosts] = useState<RunningCosts>(EMPTY_RUNNING_COSTS);
  const [openToOffers, setOpenToOffers] = useState(true);
  const [swap, setSwap] = useState<SwapDetails>(
    swapMode ? { open_to_swaps: true, swap_wanted: "" } : EMPTY_SWAP,
  );
  const [intent, setIntentState] = useState<DealIntent>(swapMode ? "swap" : "sale");
  const intentSet = intentFields(intent);
  function setIntent(next: DealIntent) {
    setIntentState(next);
    setSwap((s) => ({ ...s, open_to_swaps: intentFields(next).open_to_swaps }));
    if (next !== "sale") setAuctionChoice((a) => ({ ...a, format: "fixed" }));
  }
  const [damage, setDamage] = useState<DamageMark[]>([]);
  const [condition, setCondition] = useState<CarCondition | null>(null);
  const [tags, setTags] = useState("");
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);

  const allPhotos = useMemo(
    () => [...selectedPhotos, ...uploadedPhotos],
    [selectedPhotos, uploadedPhotos],
  );

  function selectCar(id: string) {
    setGarageCarId(id);
    const car = cars?.find((c) => c.id === id);
    if (car?.mileage != null) setMileage(String(car.mileage));
    // Start the spec sheet from what the garage already knows, then top it
    // up from the catalogue and mods (empty fields only).
    const base: ListingSpecs = {
      ...EMPTY_SPECS,
      make: car?.make ?? null,
      model: car?.model ?? null,
      year: car?.year ?? null,
      fuel_type: car?.fuel_type ?? null,
      transmission: car?.transmission ?? null,
      colour: car?.color ? car.color.slice(0, 30) : null,
      power_bhp: car?.horsepower ?? null,
    };
    setSpecs(base);
    setAutoFilled(0);
    void fetchGarageFill(id).then((fill) => {
      setSpecs((current) => mergeEmpty(current, fill.specs).next);
      const merged = mergeEmpty(base, fill.specs).next;
      setAutoFilled(Object.values(merged).filter((v) => v !== null && v !== "").length);
      if (fill.mileage != null) setMileage((m) => m || String(fill.mileage));
    });
    setSelectedPhotos(car?.photo_url ? [car.photo_url] : []);
    setUploadedPhotos([]);
  }

  function fillFromAdvert(advert: PastedAdvert) {
    let filled = 0;
    if (advert.headline && !headline) {
      setHeadline(advert.headline);
      filled++;
    }
    if (advert.price != null && !price) {
      setPrice(String(advert.price));
      filled++;
    }
    if (advert.mileage != null && !mileage) {
      setMileage(String(advert.mileage));
      filled++;
    }
    if (advert.description && !description.trim()) {
      setDescription(advert.description);
      filled++;
    }
    if (detailsOn) {
      const { added } = mergeEmpty(specs, {
        fuel_type: advert.fuel_type,
        transmission: advert.transmission,
      });
      if (added.length) {
        setSpecs(
          (current) =>
            mergeEmpty(current, { fuel_type: advert.fuel_type, transmission: advert.transmission })
              .next,
        );
        filled += added.length;
      }
    }
    announcePasteFill(filled, advert);
  }

  function togglePhoto(url: string) {
    if (!selectedPhotos.includes(url) && allPhotos.length >= MAX_CAR_LISTING_PHOTOS) {
      toast.error(`A listing can have up to ${MAX_CAR_LISTING_PHOTOS} photos.`);
      return;
    }
    setSelectedPhotos((prev) =>
      prev.includes(url) ? prev.filter((p) => p !== url) : [...prev, url],
    );
  }

  async function handleUploadPhotos(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (files.length === 0) return;

    const remainingSlots = MAX_CAR_LISTING_PHOTOS - allPhotos.length;
    if (remainingSlots <= 0) {
      toast.error(`A listing can have up to ${MAX_CAR_LISTING_PHOTOS} photos.`);
      return;
    }

    const validFiles = files.filter((file) => {
      const problem = validateImageFile(file);
      if (problem) toast.error(problem);
      return !problem;
    });
    const filesToUpload = validFiles.slice(0, remainingSlots);
    if (validFiles.length > remainingSlots) {
      toast.error(
        `Only ${remainingSlots} more photo${remainingSlots === 1 ? "" : "s"} can be added. The limit is ${MAX_CAR_LISTING_PHOTOS}.`,
      );
    }
    if (filesToUpload.length === 0) return;

    setUploading(true);
    const uploadedUrls: string[] = [];
    try {
      for (const file of filesToUpload) {
        try {
          uploadedUrls.push(await uploadImage("user-media", userId, file));
        } catch (err) {
          toast.error(
            err instanceof Error ? `${file.name}: ${err.message}` : `Couldn't upload ${file.name}`,
          );
        }
      }
      if (uploadedUrls.length > 0) {
        setUploadedPhotos((prev) => [...prev, ...uploadedUrls]);
      }
    } finally {
      setUploading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (savingRef.current) return;
    if (!selectedCar) {
      toast.error("Pick a car from your garage first.");
      return;
    }
    if (allPhotos.length < MIN_CAR_LISTING_PHOTOS) {
      toast.error("Add at least one photo.");
      return;
    }
    if (allPhotos.length > MAX_CAR_LISTING_PHOTOS) {
      toast.error(`A listing can have up to ${MAX_CAR_LISTING_PHOTOS} photos.`);
      return;
    }
    if (asAuction && !(Number(price) >= 1)) {
      toast.error("Set a starting price for your auction.");
      return;
    }
    if (asAuction && auctionChoice.reserve && Number(auctionChoice.reserve) < Number(price)) {
      toast.error("The reserve must be at least the starting price.");
      return;
    }
    if (intent === "sale_or_swap" && !(Number(price) >= 1)) {
      toast.error("Add your asking price, or pick Just looking.");
      return;
    }
    const swapResult = swapFields(swap);
    if (!swapResult.ok) {
      toast.error(swapResult.error);
      return;
    }
    savingRef.current = true;
    setSaving(true);
    try {
      const listingId = await createListing({
        userId,
        carId: selectedCar.car_id ?? null,
        garageCarId: selectedCar.id,
        showCarStats,
        type: "car",
        title: `${selectedCar.make} ${selectedCar.model}${selectedCar.generation ? ` (${selectedCar.generation})` : ""}`,
        description: swap.open_to_swaps ? appendSwapTags(description, tags) : description,
        price: intentSet.keepPrice && price ? Number(price) : null,
        mileage: mileage ? Number(mileage) : null,
        photos: allPhotos,
        damageMarks: damage,
        carCondition: condition,
        auction: asAuction ? auctionInsert(auctionChoice, Number(price)) : undefined,
        headline: headline.trim() || null,
        locationArea: market ? area : null,
        specs: detailsOn ? specs : undefined,
        extras: {
          ...swapResult.fields,
          ...(upgrade
            ? {
                ...costs,
                open_to_offers: openToOffers,
                location_district: place?.district ?? null,
                location_lat: place?.lat ?? null,
                location_lng: place?.lng ?? null,
              }
            : {}),
          // Swap choices decide offers themselves so the advert reads right.
          ...(intentSet.open_to_offers !== undefined
            ? { open_to_offers: intentSet.open_to_offers }
            : {}),
        },
      });
      if (asAuction && auctionChoice.reserve) {
        await setReserve(listingId, Number(auctionChoice.reserve)).catch(() =>
          toast.error("Listed, but the reserve couldn't be saved. Set it from your listing."),
        );
      }
      if (pushToFeed) {
        try {
          const postId = await createPost({
            userId,
            body:
              (swap.open_to_swaps ? appendSwapTags(description, tags) : description) ||
              `${selectedCar.nickname} is up for sale${price ? ` — £${Number(price).toLocaleString("en-GB")}` : ""}`,
            carId: selectedCar.car_id || undefined,
            postedAsGarageCarId: selectedCar.id,
            category: "for_sale",
            listingId,
          });
          await attachImagesToPost(postId, allPhotos.slice(0, 5));
        } catch {
          toast.warning("Your advert is live, but it couldn't also be shared to the feed.");
        }
      }
      toast.success("Your advert is live");
      navigate({ to: swap.open_to_swaps ? "/swaps" : "/marketplace" });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't create your advert");
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  // No car in the garage yet: type the car into the quick advert instead of
  // sending them away to the garage first. Decided once, so adding the car to
  // the garage after posting doesn't swap the screen out from under them.
  if (quickSell === null && !isLoading && cars) setQuickSell(cars.length === 0);
  if (quickSell)
    return (
      <SwapAdvertWizard
        userId={userId}
        mode={swapMode ? "swap" : "sell"}
        typeIn={cars ? cars.length > 0 : false}
      />
    );

  return (
    <div className="mx-auto max-w-xl px-4 py-10">
      <button onClick={onBack} className="text-sm text-muted-foreground hover:text-foreground">
        ← Back
      </button>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight">
        {swapMode ? "Post your car for swaps" : "Which car are you selling?"}
      </h1>
      <EasyListingNote required="your car and one photo are" />

      {isLoading && <p className="mt-4 text-sm text-muted-foreground">Loading your garage…</p>}

      {!garageCarId && cars && cars.length > 0 && (
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {cars.map((car) => (
            <button
              key={car.id}
              onClick={() => selectCar(car.id)}
              className="flex flex-col items-center gap-2 rounded-lg border border-border bg-card p-4 text-center hover:border-primary hover:bg-accent"
            >
              <div className="relative">
                <Avatar photoUrl={car.photo_url} fallback={car.nickname} className="size-14" />
                <CarLogo
                  make={car.make}
                  className="absolute -bottom-1 -right-1 size-5 border border-background"
                />
              </div>
              <span className="text-sm font-medium">{car.nickname}</span>
              <span className="text-xs text-muted-foreground">
                {car.make} {car.model}
              </span>
            </button>
          ))}
          {/* Selling a car that isn't in the garage: type it in, and we ask
              about the garage after posting. */}
          <button
            type="button"
            onClick={() => setQuickSell(true)}
            className="flex flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-border bg-card p-4 text-center hover:border-primary hover:bg-accent"
          >
            <span className="flex size-14 items-center justify-center rounded-full bg-muted">
              <PlusCircle className="size-7 text-primary" aria-hidden />
            </span>
            <span className="text-sm font-medium">Another car</span>
            <span className="text-xs text-muted-foreground">Not in your garage</span>
          </button>
        </div>
      )}

      {selectedCar && (
        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div className="flex items-center gap-3 rounded-lg border border-border bg-card p-3">
            <Avatar
              photoUrl={selectedCar.photo_url}
              fallback={selectedCar.nickname}
              className="size-12"
            />
            <div>
              <p className="font-medium">{selectedCar.nickname}</p>
              <p className="text-xs text-muted-foreground">
                {selectedCar.make} {selectedCar.model}
                {selectedCar.generation ? ` (${selectedCar.generation})` : ""}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setGarageCarId("")}
              className="ml-auto text-xs text-muted-foreground underline"
            >
              Change car
            </button>
          </div>

          <PasteAdvertBox onFill={fillFromAdvert} />

          <Field label="Ad headline">
            <input
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              maxLength={80}
              placeholder="e.g. Widebody M4 — turn heads on every drive"
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
            />
            <span className="block text-xs text-muted-foreground">
              A short line to grab attention — shown with the price.
            </span>
          </Field>

          {upgrade && (
            <LocationField
              value={place}
              onChange={setPlace}
              onTown={(town) => !area && setArea(town)}
            />
          )}
          {market && <AreaField value={area} onChange={setArea} />}

          <IntentPicker value={intent} onChange={setIntent} />
          {intent !== "sale" && <SwapFields value={swap} onChange={setSwap} hideToggle />}

          {auctionsOn && intent === "sale" && (
            <AuctionChoiceFields value={auctionChoice} onChange={setAuctionChoice} />
          )}
          <div className="grid grid-cols-2 gap-3">
            {intentSet.keepPrice ? (
              <Field
                label={
                  asAuction
                    ? "Starting price (£)"
                    : intent === "swap"
                      ? "Guide value (£)"
                      : intent === "sale_or_swap"
                        ? "Asking price (£)"
                        : "Price (£)"
                }
              >
                <input
                  type="number"
                  min="0"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder={
                    asAuction ? "e.g. 1000" : intent === "swap" ? "Optional" : "Blank = POA"
                  }
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                />
              </Field>
            ) : (
              <div className="flex items-end pb-2 text-xs text-muted-foreground">
                No price needed. People can offer cash or a swap.
              </div>
            )}
            <Field label="Mileage">
              <input
                type="number"
                min="0"
                value={mileage}
                onChange={(e) => setMileage(e.target.value)}
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              />
            </Field>
          </div>

          {detailsOn && autoFilled > 0 && <AutoFilledNote count={autoFilled} />}
          {detailsOn && <VehicleSpecsFields value={specs} onChange={setSpecs} />}
          {upgrade && <RunningCostFields value={costs} onChange={setCosts} />}

          <div className="space-y-2">
            <p className="text-sm font-medium">
              Photos ({allPhotos.length}/{MAX_CAR_LISTING_PHOTOS})
            </p>
            <p className="text-xs text-muted-foreground">
              One photo is enough to list. {RECOMMENDED_CAR_LISTING_PHOTOS}+ photos rank much higher
              — select several at once (up to {MAX_CAR_LISTING_PHOTOS}).
            </p>
            <PhotoGuide count={allPhotos.length} />
            {existingPhotos && existingPhotos.length > 0 && (
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                {existingPhotos.map((photo) => (
                  <button
                    type="button"
                    key={photo.id}
                    onClick={() => togglePhoto(photo.photo_url)}
                    className={`relative aspect-video overflow-hidden rounded-md ring-2 ${selectedPhotos.includes(photo.photo_url) ? "ring-primary" : "ring-transparent"}`}
                  >
                    <img src={photo.photo_url} alt="" className="size-full object-cover" />
                  </button>
                ))}
              </div>
            )}
            {uploadedPhotos.length > 0 && (
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                {uploadedPhotos.map((url) => (
                  <div key={url} className="group relative aspect-video overflow-hidden rounded-md">
                    <img src={url} alt="" className="size-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setUploadedPhotos((prev) => prev.filter((p) => p !== url))}
                      className="absolute right-1 top-1 rounded bg-black/60 p-1 text-white"
                    >
                      <X className="size-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
            <label
              className={`inline-flex items-center gap-1.5 rounded-md border border-input px-3 py-1.5 text-sm font-medium ${uploading || allPhotos.length >= MAX_CAR_LISTING_PHOTOS ? "cursor-not-allowed opacity-50" : "cursor-pointer hover:bg-accent"}`}
            >
              {uploading ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Upload className="size-3.5" />
              )}
              {uploading
                ? "Uploading photos…"
                : allPhotos.length >= MAX_CAR_LISTING_PHOTOS
                  ? "15 photo limit reached"
                  : "Add photos"}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                multiple
                className="hidden"
                onChange={handleUploadPhotos}
                disabled={uploading || allPhotos.length >= MAX_CAR_LISTING_PHOTOS}
              />
            </label>
          </div>

          <Field label="Description">
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={5}
              placeholder="Service history, condition, why you're selling, any extras…"
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
            />
          </Field>

          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={showCarStats}
              onChange={(e) => setShowCarStats(e.target.checked)}
            />
            Show this car's likes, dislikes, rank and followers on the listing
          </label>

          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={pushToFeed}
              onChange={(e) => setPushToFeed(e.target.checked)}
            />
            {swap.open_to_swaps
              ? 'Also share to the community feed as a "Car swap" card'
              : 'Also post this to the feed as a "For Sale" card'}
          </label>

          {upgrade && intent === "sale" && (
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={openToOffers}
                onChange={(e) => setOpenToOffers(e.target.checked)}
              />
              Let buyers make offers
            </label>
          )}
          <CarConditionPicker value={condition} onChange={setCondition} />
          <CarDamageEditor value={damage} onChange={setDamage} />
          {swap.open_to_swaps && (
            <Field label="Swap tags (optional)">
              <input
                value={tags}
                onChange={(event) => setTags(event.target.value)}
                maxLength={160}
                placeholder="#drift #manual #golfr"
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              />
            </Field>
          )}

          <ListingQualityMeter
            {...listingQuality({
              isCar: true,
              photos: allPhotos.length,
              description,
              headline,
              specsFilled: specsFilledCount(specs),
              motDate: !!specs.mot_expiry,
              serviceHistory: !!specs.service_history,
              location: !!place || !!area.trim(),
            })}
          />

          {allPhotos.length > 0 && (
            <div className="rounded-lg border border-dashed border-border p-3">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Preview
              </p>
              <div className="overflow-hidden rounded-md">
                <img src={allPhotos[0]} alt="" className="aspect-video w-full object-cover" />
              </div>
              {headline && <p className="mt-2 font-semibold">{headline}</p>}
              <p className="mt-1 text-sm text-muted-foreground">
                {selectedCar.year ? `${selectedCar.year} ` : ""}
                {selectedCar.make} {selectedCar.model}
                {selectedCar.generation ? ` (${selectedCar.generation})` : ""}
              </p>
              <p className="text-lg font-bold">
                {price ? `£${Number(price).toLocaleString("en-GB")}` : "POA"}
              </p>
              {mileage && (
                <p className="text-xs text-muted-foreground">
                  {Number(mileage).toLocaleString()} miles
                </p>
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={saving}
            className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
          >
            {saving
              ? "Publishing…"
              : swap.open_to_swaps
                ? "Publish swap advert"
                : "Publish listing"}
          </button>
        </form>
      )}
    </div>
  );
}

function SellSomethingElseForm({
  onBack,
  userId,
  navigate,
}: {
  onBack: () => void;
  userId: string;
  navigate: ReturnType<typeof useNavigate>;
}) {
  const [carId, setCarId] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const auctionsOn = useAuctionsFeature();
  const [auctionChoice, setAuctionChoice] = useState<AuctionChoice>({
    format: "fixed",
    days: 7,
    reserve: "",
  });
  const asAuction = auctionsOn && auctionChoice.format === "auction";
  const [saving, setSaving] = useState(false);
  const [area, setArea] = useState("");
  const market = useMarketplaceFeatures();
  const upgrade = useMarketUpgradeFeature();
  const [place, setPlace] = useState<PlaceFix | null>(null);
  usePrefillPlace(place, setPlace, area, setArea);
  const [details, setDetails] = useState<PartDetails>(EMPTY_PART_DETAILS);
  const [openToOffers, setOpenToOffers] = useState(true);
  const [swap, setSwap] = useState<SwapDetails>(EMPTY_SWAP);
  const [photos, setPhotos] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);

  async function handleUploadPhotos(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    const room = MAX_PART_PHOTOS - photos.length;
    const valid = files.filter((file) => {
      const problem = validateImageFile(file);
      if (problem) toast.error(problem);
      return !problem;
    });
    if (valid.length > room) toast.error(`Up to ${MAX_PART_PHOTOS} photos.`);
    const batch = valid.slice(0, Math.max(room, 0));
    if (!batch.length) return;
    setUploading(true);
    try {
      for (const file of batch) {
        try {
          const url = await uploadImage("user-media", userId, file);
          setPhotos((prev) => [...prev, url]);
        } catch (err) {
          toast.error(err instanceof Error ? err.message : `Couldn't upload ${file.name}`);
        }
      }
    } finally {
      setUploading(false);
    }
  }

  function fillFromAdvert(advert: PastedAdvert) {
    let filled = 0;
    if (advert.headline && !title) {
      setTitle(advert.headline);
      filled++;
    }
    if (advert.price != null && !price) {
      setPrice(String(advert.price));
      filled++;
    }
    if (advert.description && !description.trim()) {
      setDescription(advert.description);
      filled++;
    }
    announcePasteFill(filled, advert);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (upgrade && !details.collection_available && !details.postage_available) {
      toast.error("Choose collection, postage or both.");
      return;
    }
    if (asAuction && !(Number(price) >= 1)) {
      toast.error("Set a starting price for your auction.");
      return;
    }
    if (asAuction && auctionChoice.reserve && Number(auctionChoice.reserve) < Number(price)) {
      toast.error("The reserve must be at least the starting price.");
      return;
    }
    const swapResult = swapFields(swap, "part");
    if (!swapResult.ok) {
      toast.error(swapResult.error);
      return;
    }
    setSaving(true);
    try {
      const partListingId = await createListing({
        userId,
        carId,
        showCarStats: false,
        type: "part",
        title,
        description,
        price: price ? Number(price) : null,
        photos,
        auction: asAuction ? auctionInsert(auctionChoice, Number(price)) : undefined,
        locationArea: market ? area : null,
        extras: {
          ...swapResult.fields,
          ...(upgrade
            ? {
                ...details,
                open_to_offers: openToOffers,
                location_district: place?.district ?? null,
                location_lat: place?.lat ?? null,
                location_lng: place?.lng ?? null,
              }
            : {}),
        },
      });
      if (asAuction && auctionChoice.reserve) {
        await setReserve(partListingId, Number(auctionChoice.reserve)).catch(() =>
          toast.error("Listed, but the reserve couldn't be saved. Set it from your listing."),
        );
      }
      toast.success(asAuction ? "Auction started" : "Listing created");
      navigate({ to: "/marketplace" });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't create listing");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-xl px-4 py-10">
      <button onClick={onBack} className="text-sm text-muted-foreground hover:text-foreground">
        ← Back
      </button>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight">Sell a part or other item</h1>
      <EasyListingNote required="a title is" />
      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <PasteAdvertBox onFill={fillFromAdvert} />
        <Field label="Which car does it fit? (optional)">
          <CarPicker value={carId} onChange={setCarId} />
        </Field>
        <Field label="Title">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
          />
        </Field>
        {upgrade && <PartDetailsFields value={details} onChange={setDetails} />}

        <div className="space-y-2">
          <p className="text-sm font-medium">
            Photos ({photos.length}/{MAX_PART_PHOTOS})
          </p>
          <p className="text-xs text-muted-foreground">
            Show it from a few angles, any part numbers, and any wear.
          </p>
          {photos.length > 0 && (
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
              {photos.map((url) => (
                <div key={url} className="relative aspect-square overflow-hidden rounded-md">
                  <img src={url} alt="" className="size-full object-cover" />
                  <button
                    type="button"
                    aria-label="Remove photo"
                    onClick={() => setPhotos((prev) => prev.filter((p) => p !== url))}
                    className="absolute right-1 top-1 rounded bg-black/60 p-1 text-white"
                  >
                    <X className="size-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
          <label
            className={`inline-flex items-center gap-1.5 rounded-md border border-input px-3 py-1.5 text-sm font-medium ${uploading || photos.length >= MAX_PART_PHOTOS ? "cursor-not-allowed opacity-50" : "cursor-pointer hover:bg-accent"}`}
          >
            {uploading ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <Upload className="size-3.5" />
            )}
            {uploading ? "Uploading…" : "Add photos"}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              multiple
              className="hidden"
              onChange={handleUploadPhotos}
              disabled={uploading || photos.length >= MAX_PART_PHOTOS}
            />
          </label>
        </div>

        {upgrade && (
          <LocationField
            value={place}
            onChange={setPlace}
            onTown={(town) => !area && setArea(town)}
          />
        )}
        {market && <AreaField value={area} onChange={setArea} />}

        {auctionsOn && <AuctionChoiceFields value={auctionChoice} onChange={setAuctionChoice} />}
        <Field label={asAuction ? "Starting price (£)" : "Price (£)"}>
          <input
            type="number"
            min="0"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
          />
        </Field>
        <Field label="Description">
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={6}
            placeholder="Part numbers, what it came off, condition, why you're selling…"
            className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
          />
        </Field>
        {upgrade && (
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={openToOffers}
              onChange={(e) => setOpenToOffers(e.target.checked)}
            />
            Let buyers make offers
          </label>
        )}
        <ListingQualityMeter
          {...listingQuality({
            isCar: false,
            photos: photos.length,
            description,
            headline: "",
            specsFilled: (details.part_category ? 1 : 0) + (details.item_condition ? 1 : 0),
            motDate: false,
            serviceHistory: false,
            location: !!place || !!area.trim(),
          })}
        />
        <button
          type="submit"
          disabled={saving}
          className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
        >
          {saving ? "Publishing…" : "Publish listing"}
        </button>
      </form>
    </div>
  );
}

const MAX_PART_PHOTOS = 10;

/** Sets expectations: quick to list, but detail is rewarded. */
function EasyListingNote({ required }: { required: string }) {
  return (
    <p className="mt-2 flex items-start gap-2 rounded-lg bg-primary/5 p-3 text-sm text-muted-foreground">
      <Sparkles className="mt-0.5 size-4 shrink-0 text-primary" />
      <span>
        Only {required} needed — everything else is optional.{" "}
        <span className="font-medium text-foreground">
          The more detail you add, the higher your advert ranks
        </span>{" "}
        and the faster it tends to sell. You can always add more later.
      </span>
    </p>
  );
}

function AreaField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <Field label="Area (optional)">
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        maxLength={60}
        placeholder="Town or city, e.g. Leeds"
        className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
      />
      <span className="block text-xs text-muted-foreground">
        Buyers look for things near them. Just the town — never your address.
      </span>
    </Field>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-sm font-medium">{label}</span>
      {children}
    </label>
  );
}
