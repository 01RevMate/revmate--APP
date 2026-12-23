import { CarLogo } from "@/components/CarLogo";
import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  ArrowRight,
  CarFront,
  Check,
  CircleCheck,
  Eye,
  Loader2,
  Plus,
  Warehouse,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ListingPhotosEditor } from "@/components/ListingPhotosEditor";
import { ShareListingButton } from "@/components/ShareListingButton";
import {
  createListing,
  fetchMySellableGarageCars,
  linkListingToGarageCar,
  MAX_CAR_LISTING_PHOTOS,
} from "@/lib/listings";
import { addCarPhoto, addGarageCar, fetchCarPhotos } from "@/lib/garage";
import { createPost, attachImagesToPost } from "@/lib/posts";
import { appendSwapTags, swapFields } from "@/lib/swaps";
import {
  garageFuelFor,
  garageNicknameFor,
  SELL_ADVERT_STEPS,
  sellAdvertPrice,
  SWAP_ADVERT_STEPS,
  tidyMake,
  swapAdvertValue,
  swapCarError,
  swapValueLabel,
  guessMakeModel,
} from "@/lib/swapAdvert";
import { FUEL_LABELS, TRANSMISSION_LABELS } from "@/lib/vehicleSpecs";
import { CarDamageEditor, CarDamageDisplay } from "@/components/CarDamageMap";
import { CarConditionPicker } from "@/components/CarCondition";
import type { CarCondition } from "@/lib/carCondition";
import type { DamageMark } from "@/lib/carDamage";
import { parsePastedAdvert } from "@/lib/advertPaste";
import { clearPendingAdvert, readPendingAdvertDetails } from "@/lib/pendingAdvert";
import { markMemberActive } from "@/lib/nudgeStages";
import { LocationField } from "@/components/SellExtras";
import { useMarketUpgradeFeature, type PlaceFix } from "@/lib/marketDeals";
import { useMarketplaceFeatures } from "@/lib/marketplace";
import { useMyPlace } from "@/lib/myArea";
import {
  APPROVED_VEHICLE_MAKES,
  canonicalApprovedVehicleMake,
  isApprovedVehicleMake,
} from "@/lib/approvedVehicleMakes";

type Posted = { id: string; title: string; linked: boolean; inFeed: boolean };
type SellIntent = "sale" | "sale_or_swap";

/**
 * Step-by-step car advert. "swap" posts to the swap feed; "sell" is the quick
 * way to sell a car that isn't in the garage yet. After posting, it offers to
 * add the car to the garage, then shows what to do next.
 */
export function SwapAdvertWizard({
  userId,
  presetGarageCarId,
  mode = "swap",
  typeIn = false,
}: {
  userId: string;
  presetGarageCarId?: string | undefined;
  mode?: "sell" | "swap";
  /** They chose "Another car": skip the garage picker and type it in. */
  typeIn?: boolean;
}) {
  const selling = mode === "sell";
  const steps = selling ? SELL_ADVERT_STEPS : SWAP_ADVERT_STEPS;
  const qc = useQueryClient();
  const [step, setStep] = useState(0);
  const [garageId, setGarageId] = useState("");
  // With garage cars, the boxes only show once a car is picked or they tap
  // "My car isn't here", so nothing looks filled in before they've chosen.
  const [manual, setManual] = useState(false);
  const [make, setMake] = useState("");
  const [model, setModel] = useState("");
  const [year, setYear] = useState("");
  const [mileage, setMileage] = useState("");
  const [fuel, setFuel] = useState("");
  const [gearbox, setGearbox] = useState("");
  const [photos, setPhotos] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [choosing, setChoosing] = useState(false);
  const [valueMode, setValueMode] = useState<"open" | "guide">("open");
  const [value, setValue] = useState("");
  const [intent, setIntent] = useState<SellIntent>("sale");
  const [price, setPrice] = useState("");
  const [wanted, setWanted] = useState("");
  const [description, setDescription] = useState("");
  const [tags, setTags] = useState("");
  const [damage, setDamage] = useState<DamageMark[]>([]);
  const [condition, setCondition] = useState<CarCondition | null>(null);
  const [share, setShare] = useState(true);
  const [busy, setBusy] = useState(false);
  const [posted, setPosted] = useState<Posted | null>(null);
  // Optional area, so the advert shows under "Near me". Starts from the
  // member's own private area (shown here, and they can change or clear it).
  const locationOn = useMarketUpgradeFeature();
  const areaOn = useMarketplaceFeatures();
  const myPlace = useMyPlace();
  const [place, setPlace] = useState<PlaceFix | null>(null);
  const [placeTouched, setPlaceTouched] = useState(false);
  useEffect(() => {
    if (myPlace && !placeTouched) setPlace((current) => current ?? myPlace);
  }, [myPlace, placeTouched]);
  const saving = useRef(false);
  const selection = useRef(0);
  const {
    data: cars,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ["my-sellable-garage-cars", userId],
    queryFn: () => fetchMySellableGarageCars(userId),
  });
  const car = cars?.find((item) => item.id === garageId);
  const title = [year, make.trim(), model.trim()].filter(Boolean).join(" ");
  const swapping = !selling || intent === "sale_or_swap";
  const wishes = wanted.trim() || "Open to ideas — show me what you’d swap.";
  const leaveTo = selling ? "/marketplace" : "/swaps";

  // Came from revmate.co.uk/swap-free or /sell-free: use what they pasted there.
  useEffect(() => {
    const pending = readPendingAdvertDetails();
    // A swap draft fills the swap steps and a sale draft the sale steps, never the other.
    if (!pending || pending.kind !== (selling ? "sell" : "swap")) return;
    const ad = pending.text.trim() ? parsePastedAdvert(pending.text) : null;
    if (pending.wanted.trim()) setWanted(pending.wanted.trim());
    if (ad) {
      const found = guessMakeModel(pending.text, canonicalApprovedVehicleMake);
      if (found) {
        setMake(found.make);
        if (found.model) setModel(found.model);
      }
      setDescription(ad.description.slice(0, 4000));
      if (ad.mileage != null) setMileage(String(ad.mileage));
      const year = ad.headline?.match(/\b(19[5-9]\d|20[0-4]\d)\b/)?.[1];
      if (year) setYear(year);
      if (ad.fuel_type && FUEL_LABELS[ad.fuel_type]) setFuel(ad.fuel_type);
      if (ad.transmission && TRANSMISSION_LABELS[ad.transmission]) setGearbox(ad.transmission);
      if (ad.price != null) {
        if (selling) setPrice(String(ad.price));
        else {
          setValueMode("guide");
          setValue(String(ad.price));
        }
      }
    }
    // Kept until the advert is actually posted, so a refresh or going back
    // doesn't lose it.
    toast.success("We’ve filled in your car from what you wrote. Just check it and add photos.");
  }, [selling]);

  async function choose(id: string) {
    const current = ++selection.current;
    if (id) setManual(false);
    const picked = cars?.find((item) => item.id === id);
    setGarageId(id);
    setMake(picked?.make ?? "");
    setModel(picked?.model ?? "");
    setYear(picked?.year ? String(picked.year) : "");
    setMileage(picked?.mileage != null ? String(picked.mileage) : "");
    setFuel(picked?.fuel_type ?? "");
    setGearbox(picked?.transmission ?? "");
    setPhotos(picked?.photo_url ? [picked.photo_url] : []);
    if (!picked) {
      setChoosing(false);
      return;
    }
    setChoosing(true);
    try {
      const existing = await fetchCarPhotos(id);
      if (selection.current === current)
        setPhotos(
          [
            ...new Set(
              [picked.photo_url, ...existing.map((p) => p.photo_url)].filter((url): url is string =>
                Boolean(url),
              ),
            ),
          ].slice(0, MAX_CAR_LISTING_PHOTOS),
        );
    } catch {
      toast.warning("Couldn’t load extra garage photos. You can add them yourself.");
    } finally {
      if (selection.current === current) setChoosing(false);
    }
  }

  function priceError(): string | null {
    try {
      if (selling) sellAdvertPrice(price);
      else swapAdvertValue(valueMode, value);
      return null;
    } catch (e) {
      return e instanceof Error ? e.message : "Check your price.";
    }
  }

  function next() {
    const error =
      step === 0
        ? cars?.length && !typeIn && !manual && !garageId
          ? "Tap your car, or My car isn't here."
          : swapCarError(make, model, year, mileage)
        : step === 1 && photos.length === 0
          ? "Add at least one photo."
          : step === 2
            ? priceError()
            : null;
    if (error) return void toast.error(error);
    if (step === 0) {
      const tidy = tidyMake(make, canonicalApprovedVehicleMake);
      if (tidy !== make) setMake(tidy);
    }
    setStep((s) => Math.min(4, s + 1));
  }

  async function publish() {
    if (saving.current || uploading || choosing) return;
    const error =
      swapCarError(make, model, year, mileage) ??
      (photos.length === 0 ? "Add at least one photo." : priceError());
    if (error) return void toast.error(error);
    const amount = selling ? sellAdvertPrice(price) : swapAdvertValue(valueMode, value);
    const swap = swapFields({ open_to_swaps: swapping, swap_wanted: swapping ? wishes : "" });
    if (!swap.ok) return void toast.error(swap.error);
    saving.current = true;
    setBusy(true);
    try {
      const fallback = selling
        ? `${title} for sale.${swapping ? (wanted.trim() ? ` Open to swaps for ${wanted.trim()}.` : " Open to swaps.") : ""}`
        : `${title} is up for swaps. ${wishes}`;
      const body = appendSwapTags(description.trim() || fallback, tags);
      const id = await createListing({
        userId,
        carId: car?.car_id ?? null,
        ...(garageId ? { garageCarId: garageId } : {}),
        showCarStats: Boolean(garageId),
        type: "car",
        title,
        description: body,
        price: amount,
        mileage: Number(mileage),
        photos,
        damageMarks: damage,
        carCondition: condition,
        specs: {
          make: make.trim(),
          model: model.trim(),
          year: Number(year),
          ...(fuel ? { fuel_type: fuel } : {}),
          ...(gearbox ? { transmission: gearbox } : {}),
        },
        ...(areaOn && place?.town ? { locationArea: place.town } : {}),
        extras: {
          ...swap.fields,
          open_to_offers: selling,
          ...(locationOn && place
            ? {
                location_district: place.district,
                location_lat: place.lat,
                location_lng: place.lng,
              }
            : {}),
        },
      });
      let inFeed = false;
      if (share) {
        try {
          const post = await createPost({
            userId,
            body,
            category: "for_sale",
            listingId: id,
            ...(garageId ? { postedAsGarageCarId: garageId } : {}),
          });
          inFeed = true;
          await attachImagesToPost(post, photos.slice(0, 5));
        } catch {
          toast.warning("Your advert is posted, but couldn’t be shared to Community.");
        }
      }
      await qc.invalidateQueries({ queryKey: ["listings"] });
      markMemberActive(userId, "advert");
      clearPendingAdvert();
      setPosted({ id, title, linked: Boolean(garageId), inFeed });
      window.scrollTo({ top: 0 });
    } catch (e) {
      toast.error(
        e instanceof Error ? e.message : "Couldn’t post your advert. Your details are still here.",
      );
    } finally {
      saving.current = false;
      setBusy(false);
    }
  }

  if (posted) {
    return (
      <AfterPosting
        userId={userId}
        posted={posted}
        isSwap={swapping}
        leaveTo={leaveTo}
        car={{ make: make.trim(), model: model.trim(), year, mileage, fuel, gearbox, photos }}
        onLinked={() => setPosted({ ...posted, linked: true })}
      />
    );
  }

  return (
    <main className="mx-auto max-w-xl px-4 py-6">
      <div className="mb-5 flex items-center justify-between gap-3">
        <h1 className="text-xl font-bold">{selling ? "Sell your car" : "Post a car swap"}</h1>
        <Button variant="ghost" size="sm" asChild>
          <Link to={leaveTo}>Cancel</Link>
        </Button>
      </div>
      <form
        className="overflow-hidden rounded-lg border border-border bg-card"
        onSubmit={(e) => {
          e.preventDefault();
          if (step === 4) void publish();
          else next();
        }}
      >
        <header className="border-b border-border px-5 py-4">
          <div className="flex items-center justify-between text-sm">
            <span className="font-semibold">Step {step + 1} of 5</span>
            <span className="text-muted-foreground">{(step + 1) * 20}%</span>
          </div>
          <div
            role="progressbar"
            aria-label="Advert progress"
            aria-valuenow={(step + 1) * 20}
            aria-valuemin={0}
            aria-valuemax={100}
            className="mt-3 grid grid-cols-5 gap-1.5"
          >
            {steps.map((name, i) => (
              <span
                key={name}
                className={`h-1.5 rounded-full ${i <= step ? "bg-primary" : "bg-muted"}`}
              />
            ))}
          </div>
          <h2 className="mt-4 text-lg font-semibold">{steps[step]}</h2>
        </header>
        <div
          key={step}
          className="space-y-4 p-5 motion-safe:animate-in motion-safe:fade-in motion-safe:duration-200"
        >
          {step === 0 && (
            <>
              {isLoading ? (
                <p className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Loader2 className="size-4 animate-spin" /> Loading your cars…
                </p>
              ) : isError ? (
                <Button type="button" variant="outline" onClick={() => void refetch()}>
                  Reload your garage
                </Button>
              ) : cars && cars.length > 0 && !typeIn ? (
                <>
                  <p className="text-sm text-muted-foreground">Tap the car you're swapping.</p>
                  <div className="grid grid-cols-2 gap-3">
                    {cars.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        aria-pressed={garageId === item.id}
                        onClick={() => void choose(item.id)}
                        className={`relative overflow-hidden rounded-lg border-2 bg-card text-left transition ${garageId === item.id ? "border-primary" : "border-border"}`}
                      >
                        <div className="relative aspect-[4/3] bg-muted">
                          {item.photo_url ? (
                            <img src={item.photo_url} alt="" className="size-full object-cover" />
                          ) : (
                            <CarFront className="absolute inset-0 m-auto size-10 text-muted-foreground" />
                          )}
                          <CarLogo make={item.make} className="absolute left-2 top-2 size-8" />
                          {garageId === item.id && (
                            <span className="absolute right-2 top-2 rounded-full bg-primary p-1 text-primary-foreground">
                              <Check className="size-4" />
                            </span>
                          )}
                        </div>
                        <p className="break-words p-2.5 text-sm font-semibold">
                          {item.year} {item.make} {item.model}
                        </p>
                      </button>
                    ))}
                  </div>
                  <Button
                    type="button"
                    variant={manual ? "secondary" : "outline"}
                    className="w-full gap-2"
                    aria-pressed={manual}
                    onClick={() => {
                      setManual(true);
                      void choose("");
                    }}
                  >
                    <Plus className="size-4" aria-hidden /> My car isn't here
                  </Button>
                </>
              ) : (
                <p className="text-sm text-muted-foreground">
                  Tell us about the car. You can add it to your garage after posting.
                </p>
              )}
              {presetGarageCarId &&
                !garageId &&
                cars?.some((item) => item.id === presetGarageCarId) && (
                  <Button
                    type="button"
                    variant="secondary"
                    className="w-full"
                    onClick={() => void choose(presetGarageCarId)}
                  >
                    Use the car you selected
                  </Button>
                )}
              {(isLoading || isError || !cars?.length || typeIn || manual || !!garageId) && (
                <>
                  {cars && cars.length > 0 && !typeIn && (
                    <p className="border-t border-border pt-4 text-sm font-medium">
                      {garageId ? "Check the details" : "Type in your car"}
                    </p>
                  )}
                  <div className="grid grid-cols-2 gap-3">
                    <datalist id="revmate-makes">
                      {APPROVED_VEHICLE_MAKES.map((name) => (
                        <option key={name} value={name} />
                      ))}
                    </datalist>
                    <Field label="Make">
                      <Input
                        aria-label="Make"
                        value={make}
                        onChange={(e) => {
                          setMake(e.target.value);
                          setGarageId("");
                        }}
                        maxLength={50}
                        placeholder="e.g. Ford"
                        autoComplete="off"
                        list="revmate-makes"
                      />
                    </Field>
                    <Field label="Model">
                      <Input
                        aria-label="Model"
                        value={model}
                        onChange={(e) => {
                          setModel(e.target.value);
                          setGarageId("");
                        }}
                        maxLength={60}
                        placeholder="e.g. Fiesta"
                        autoComplete="off"
                      />
                    </Field>
                    <Field label="Year">
                      <Input
                        aria-label="Year"
                        inputMode="numeric"
                        value={year}
                        onChange={(e) => setYear(e.target.value)}
                        maxLength={4}
                        placeholder="e.g. 2015"
                      />
                    </Field>
                    <Field label="Mileage">
                      <Input
                        aria-label="Mileage"
                        inputMode="numeric"
                        value={mileage}
                        onChange={(e) => setMileage(e.target.value)}
                        maxLength={7}
                        placeholder="e.g. 98000"
                      />
                    </Field>
                    <Field label="Fuel (optional)">
                      <NativeSelect
                        label="Fuel"
                        value={fuel}
                        onChange={setFuel}
                        options={FUEL_LABELS}
                      />
                    </Field>
                    <Field label="Gearbox (optional)">
                      <NativeSelect
                        label="Gearbox"
                        value={gearbox}
                        onChange={setGearbox}
                        options={TRANSMISSION_LABELS}
                      />
                    </Field>
                  </div>
                </>
              )}
            </>
          )}
          {step === 1 && (
            <ListingPhotosEditor
              userId={userId}
              photos={photos}
              onChange={setPhotos}
              max={MAX_CAR_LISTING_PHOTOS}
              guided
              onUploadingChange={setUploading}
            />
          )}
          {step === 2 && selling && (
            <>
              <div className="grid gap-2">
                <Choice
                  selected={intent === "sale"}
                  onClick={() => setIntent("sale")}
                  title="For sale"
                  hint="Selling for cash"
                />
                <Choice
                  selected={intent === "sale_or_swap"}
                  onClick={() => setIntent("sale_or_swap")}
                  title="Sale or swap"
                  hint="Cash, or the right car in exchange"
                />
              </div>
              <Field label="Asking price (£)">
                <Input
                  aria-label="Asking price"
                  inputMode="numeric"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="4995"
                />
                <span className="block text-xs text-muted-foreground">
                  Buyers can still make you an offer.
                </span>
              </Field>
              {intent === "sale_or_swap" && (
                <Field label="Cars you’d swap for (optional)">
                  <Textarea
                    aria-label="Swap wishes"
                    value={wanted}
                    onChange={(e) => setWanted(e.target.value)}
                    maxLength={600}
                    rows={3}
                    placeholder="Open to ideas, or a manual Golf / an estate…"
                  />
                </Field>
              )}
            </>
          )}
          {step === 2 && !selling && (
            <>
              <div className="grid gap-2">
                <Button
                  type="button"
                  variant={valueMode === "open" ? "secondary" : "outline"}
                  className="h-auto justify-between whitespace-normal py-3"
                  onClick={() => setValueMode("open")}
                >
                  See what people offer{valueMode === "open" && <Check />}
                </Button>
                <Button
                  type="button"
                  variant={valueMode === "guide" ? "secondary" : "outline"}
                  className="h-auto justify-between whitespace-normal py-3"
                  onClick={() => setValueMode("guide")}
                >
                  I have a guide value{valueMode === "guide" && <Check />}
                </Button>
              </div>
              {valueMode === "guide" && (
                <Field label="Guide value (£)">
                  <Input
                    aria-label="Guide value"
                    inputMode="numeric"
                    value={value}
                    onChange={(e) => setValue(e.target.value)}
                    placeholder="5000"
                  />
                  <span className="block text-xs text-muted-foreground">
                    A guide for swaps, not an asking price.
                  </span>
                </Field>
              )}
              <Field label="Cars you’d swap for (optional)">
                <Textarea
                  aria-label="Swap wishes"
                  value={wanted}
                  onChange={(e) => setWanted(e.target.value)}
                  maxLength={600}
                  rows={3}
                  placeholder="Open to ideas, or a manual Golf / drift-ready BMW…"
                />
              </Field>
            </>
          )}
          {step === 3 && (
            <>
              {locationOn && (
                <LocationField
                  value={place}
                  onChange={(next) => {
                    setPlaceTouched(true);
                    setPlace(next);
                  }}
                />
              )}
              <Field label="Condition, modifications & history">
                <Textarea
                  aria-label="Car description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  maxLength={4000}
                  rows={5}
                  placeholder="MOT, service history, modifications and any faults…"
                />
              </Field>
              <CarConditionPicker value={condition} onChange={setCondition} />
              <CarDamageEditor value={damage} onChange={setDamage} />
              <Field label="Tags (optional)">
                <Input
                  aria-label="Tags"
                  value={tags}
                  onChange={(e) => setTags(e.target.value)}
                  maxLength={160}
                  placeholder={selling ? "#fsh #longmot #firstcar" : "#manual #drift #golfr"}
                />
              </Field>
              <label className="flex items-center gap-3 rounded-md bg-muted p-3 text-sm">
                <input
                  type="checkbox"
                  checked={share}
                  onChange={(e) => setShare(e.target.checked)}
                />
                Also share to Community
              </label>
            </>
          )}
          {step === 4 && <CarDamageDisplay value={damage} />}
          {step === 4 && (
            <>
              <div className="overflow-hidden rounded-md border border-border">
                {photos[0] && (
                  <img src={photos[0]} alt={title} className="aspect-[4/3] w-full object-cover" />
                )}
                <div className="space-y-2 p-4">
                  <h3 className="break-words text-lg font-semibold">{title}</h3>
                  <p className="text-sm text-muted-foreground">
                    {[
                      `${Number(mileage).toLocaleString("en-GB")} miles`,
                      fuel ? FUEL_LABELS[fuel] : null,
                      gearbox ? TRANSMISSION_LABELS[gearbox] : null,
                      `${photos.length} photos`,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                  <p className="text-sm font-semibold text-primary">
                    {selling
                      ? `£${Number(price.replace(/[£,\s]/g, "")).toLocaleString("en-GB")}${swapping ? " · or swap" : ""}`
                      : swapValueLabel(
                          valueMode === "open" ? null : Number(value.replace(/[£,\s]/g, "")),
                        )}
                  </p>
                  {swapping && <p className="whitespace-pre-wrap break-words text-sm">{wishes}</p>}
                  <p className="whitespace-pre-wrap break-words text-sm text-muted-foreground">
                    {appendSwapTags(description, tags)}
                  </p>
                </div>
              </div>
              <p className="rounded-md bg-muted p-3 text-xs text-muted-foreground">
                {selling
                  ? "Buyers message you on RevMate. Your phone number and email stay private. RevMate doesn’t hold money, so meet safely and check the car before paying."
                  : "Invitations come to My swaps. You can approve, decline or discuss before agreeing anything. RevMate doesn’t hold money or guarantee a swap."}
              </p>
            </>
          )}
        </div>
        <footer className="flex gap-3 border-t border-border p-4">
          <Button
            type="button"
            variant="outline"
            disabled={step === 0 || busy || uploading || choosing}
            onClick={() => setStep((s) => Math.max(0, s - 1))}
          >
            <ArrowLeft /> Back
          </Button>
          <Button type="submit" className="min-w-0 flex-1" disabled={busy || uploading || choosing}>
            {busy ? (
              <>
                <Loader2 className="animate-spin" />
                Posting…
              </>
            ) : uploading ? (
              "Uploading photos…"
            ) : choosing ? (
              "Loading photos…"
            ) : step === 4 ? (
              selling ? (
                "Post my advert"
              ) : (
                "Post my swap"
              )
            ) : (
              <>
                Next
                <ArrowRight />
              </>
            )}
          </Button>
        </footer>
      </form>
    </main>
  );
}

type TypedCar = {
  make: string;
  model: string;
  year: string;
  mileage: string;
  fuel: string;
  gearbox: string;
  photos: string[];
};

/** What happens right after posting: offer the garage, then the next useful steps. */
function AfterPosting({
  userId,
  posted,
  isSwap,
  leaveTo,
  car,
  onLinked,
}: {
  userId: string;
  posted: Posted;
  isSwap: boolean;
  leaveTo: "/marketplace" | "/swaps";
  car: TypedCar;
  onLinked: () => void;
}) {
  const qc = useQueryClient();
  const [garage, setGarage] = useState<"ask" | "adding" | "skipped">(
    // A make outside the garage list can't join the garage, so don't offer it.
    posted.linked || !isApprovedVehicleMake(car.make) ? "skipped" : "ask",
  );

  async function addToGarage() {
    setGarage("adding");
    let garageCarId: string;
    try {
      garageCarId = await addGarageCar({
        userId,
        make: car.make,
        model: car.model,
        nickname: garageNicknameFor(car.year, car.model),
        year: Number(car.year),
        mileage: Number(car.mileage),
        photoUrl: car.photos[0],
        fuelType: garageFuelFor(car.fuel),
        transmission: (car.gearbox || undefined) as Parameters<
          typeof addGarageCar
        >[0]["transmission"],
      });
    } catch (e) {
      const message = e instanceof Error ? e.message : "";
      toast.error(
        /make/i.test(message)
          ? "We couldn’t match that make to our list. Your advert is still live. You can add the car from Garage."
          : "Couldn’t add it to your garage. Your advert is still live.",
      );
      setGarage("ask");
      return;
    }
    const warnings: string[] = [];
    try {
      await linkListingToGarageCar(posted.id, userId, garageCarId);
    } catch {
      warnings.push("link");
    }
    for (const url of car.photos.slice(1)) {
      try {
        await addCarPhoto(garageCarId, url);
      } catch {
        warnings.push("photo");
        break;
      }
    }
    await Promise.all([
      qc.invalidateQueries({ queryKey: ["garage"] }),
      qc.invalidateQueries({ queryKey: ["my-sellable-garage-cars", userId] }),
      qc.invalidateQueries({ queryKey: ["listing", posted.id] }),
    ]);
    toast.success("Added to your garage");
    if (warnings.length)
      toast.warning("Some details didn’t copy across. You can finish them in Garage.");
    onLinked();
    setGarage("skipped");
  }

  return (
    <main className="mx-auto max-w-xl space-y-4 px-4 py-6">
      <section className="rounded-3xl bg-card p-6 text-center">
        <CircleCheck className="mx-auto size-12 text-emerald-500" />
        <h1 className="mt-3 text-xl font-bold">
          {isSwap && leaveTo === "/swaps" ? "Your car is in the swap feed" : "Your advert is live"}
        </h1>
        <p className="mt-1 break-words text-sm text-muted-foreground">{posted.title}</p>
      </section>

      {garage !== "skipped" && (
        <section className="rounded-3xl bg-card p-5" aria-label="Add to garage">
          <div className="flex items-start gap-3">
            <span className="app-icon flex size-11 shrink-0 items-center justify-center rounded-full bg-blue-500 text-white">
              <Warehouse className="size-5" />
            </span>
            <div className="min-w-0">
              <h2 className="font-semibold">Add this car to your garage too?</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                It shows on your profile. When it sells or swaps, it moves to Previously owned, so
                you keep its history.
              </p>
            </div>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={garage === "adding"}
              onClick={() => setGarage("skipped")}
            >
              No thanks
            </Button>
            <Button type="button" disabled={garage === "adding"} onClick={() => void addToGarage()}>
              {garage === "adding" ? (
                <>
                  <Loader2 className="animate-spin" />
                  Adding…
                </>
              ) : (
                "Yes, add it"
              )}
            </Button>
          </div>
        </section>
      )}

      {garage === "skipped" && (
        <>
          <section className="rounded-3xl bg-card p-5">
            <h2 className="font-semibold">Get it seen</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Most interest comes from a link you share. Send it to a group chat or post it on your
              story.
            </p>
            <ShareListingButton
              listingId={posted.id}
              title={posted.title}
              isSwap={isSwap}
              className="mt-4 w-full"
            />
          </section>
          <div className="grid grid-cols-2 gap-2">
            <Button variant="outline" asChild>
              <Link to="/marketplace/$listingId" params={{ listingId: posted.id }}>
                <Eye />
                View advert
              </Link>
            </Button>
            <Button asChild>
              {posted.inFeed ? (
                <Link to="/" search={{ view: "community" }}>
                  See it in the feed
                </Link>
              ) : (
                <Link to={leaveTo}>Done</Link>
              )}
            </Button>
          </div>
        </>
      )}
    </main>
  );
}

function Choice({
  selected,
  onClick,
  title,
  hint,
}: {
  selected: boolean;
  onClick: () => void;
  title: string;
  hint: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={`flex min-h-14 items-center justify-between gap-3 rounded-lg border-2 px-4 py-3 text-left transition ${selected ? "border-primary bg-primary/5" : "border-border"}`}
    >
      <span className="min-w-0">
        <span className="block text-sm font-semibold">{title}</span>
        <span className="block text-xs text-muted-foreground">{hint}</span>
      </span>
      {selected && <Check className="size-5 shrink-0 text-primary" />}
    </button>
  );
}

function NativeSelect({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: Record<string, string>;
}) {
  return (
    <select
      aria-label={label}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="h-10 w-full min-w-0 rounded-md border border-input bg-background px-3 text-sm"
    >
      <option value="">Not sure</option>
      {Object.entries(options).map(([key, name]) => (
        <option key={key} value={key}>
          {name}
        </option>
      ))}
    </select>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block min-w-0 space-y-2">
      <span className="text-sm font-medium">{label}</span>
      {children}
    </label>
  );
}
