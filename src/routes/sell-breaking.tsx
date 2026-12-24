import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Camera, Loader2, Wrench, X } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useAuthModal } from "@/hooks/useAuthModal";
import { AGE_LIMITS, useOldEnough } from "@/lib/legal";
import { AgeLimitNotice } from "@/components/AgeLimitNotice";
import { BreakerPartsEditor } from "@/components/BreakerPartsEditor";
import { CarLogo } from "@/components/CarLogo";
import { CAR_MAKES } from "@/lib/carLogos";
import { fetchGarage } from "@/lib/garage";
import { fetchMyBusinesses } from "@/lib/businesses";
import { createListing, MAX_CAR_LISTING_PHOTOS } from "@/lib/listings";
import { uploadImage, validateImageFile } from "@/lib/uploads";
import { useMyPlace } from "@/lib/myArea";
import { addBreakerParts, useBreakingFeature, type DraftPart } from "@/lib/breaking";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/sell-breaking")({
  head: () =>
    seo({
      title: "Breaking a car? List every part in one advert — RevMate",
      description:
        "Post the car you're breaking once, paste your parts list with prices, and tick parts off as they sell. Free on RevMate.",
      path: "/sell-breaking",
      image: "/og-breaking.png",
    }),
  component: SellBreakingPage,
});

const INPUT =
  "h-11 w-full rounded-xl border border-input bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring";

function SellBreakingPage() {
  const { user } = useAuth();
  const { open } = useAuthModal();
  const oldEnough = useOldEnough(AGE_LIMITS.selling);
  const ready = useBreakingFeature();

  if (!user)
    return (
      <main className="mx-auto max-w-xl px-4 py-10 text-center">
        <Wrench className="mx-auto size-10 text-primary" />
        <h1 className="mt-3 text-2xl font-bold">Breaking a car?</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          One advert for the car, every part listed under it. Join free to post.
        </p>
        <button
          type="button"
          onClick={() => open("Create a free account to list the car you're breaking.")}
          className="mt-4 min-h-11 rounded-full bg-primary px-6 font-bold text-primary-foreground"
        >
          Join free
        </button>
      </main>
    );
  if (!oldEnough) return <AgeLimitNotice years={AGE_LIMITS.selling} feature="Selling" />;
  if (!ready)
    return (
      <main className="mx-auto max-w-xl px-4 py-10 text-center text-sm text-muted-foreground">
        Breaking adverts are coming soon.{" "}
        <Link to="/sell" search={{ part: true } as never} className="font-semibold text-primary">
          Sell a single part
        </Link>
      </main>
    );
  return <BreakingForm userId={user.id} />;
}

function BreakingForm({ userId }: { userId: string }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const myPlace = useMyPlace();
  const { data: garage } = useQuery({
    queryKey: ["garage", userId],
    queryFn: () => fetchGarage(userId),
  });
  const [garageCarId, setGarageCarId] = useState<string | null>(null);
  const [make, setMake] = useState("");
  const [model, setModel] = useState("");
  const [year, setYear] = useState("");
  const [title, setTitle] = useState("");
  const [titleTouched, setTitleTouched] = useState(false);
  const [description, setDescription] = useState("");
  const [area, setArea] = useState<string | null>(null);
  const [photos, setPhotos] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [parts, setParts] = useState<DraftPart[]>([]);
  const [saving, setSaving] = useState(false);
  // Breaker yards: post as their RevMate business (optional).
  const { data: businesses } = useQuery({
    queryKey: ["my-businesses", userId],
    queryFn: () => fetchMyBusinesses(userId),
    retry: false,
  });
  const [businessId, setBusinessId] = useState<string | null>(null);

  const shownArea = area ?? myPlace?.town ?? "";
  const autoTitle = [year, make, model].filter(Boolean).join(" ").trim();
  const shownTitle = titleTouched ? title : autoTitle ? `${autoTitle} breaking` : title;
  const named = parts.filter((p) => p.name.trim());

  function pickCar(id: string) {
    const car = garage?.find((c) => c.id === id);
    if (!car) return;
    setGarageCarId(id);
    setMake(car.make);
    setModel(car.model);
    setYear(car.year ? String(car.year) : "");
    if (car.photo_url && !photos.includes(car.photo_url)) setPhotos((p) => [car.photo_url!, ...p]);
  }

  async function upload(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []).slice(0, MAX_CAR_LISTING_PHOTOS - photos.length);
    e.target.value = "";
    setUploading(true);
    try {
      for (const file of files) {
        const problem = validateImageFile(file);
        if (problem) {
          toast.error(problem);
          continue;
        }
        try {
          const url = await uploadImage("user-media", userId, file);
          setPhotos((p) => [...p, url]);
        } catch (err) {
          toast.error(
            err instanceof Error && err.name === "MetadataError"
              ? err.message
              : `Couldn't upload ${file.name}`,
          );
        }
      }
    } finally {
      setUploading(false);
    }
  }

  async function submit() {
    if (!make.trim() || !model.trim()) {
      toast.error("Add the car's make and model.");
      return;
    }
    if (!named.length) {
      toast.error("Add at least one part.");
      return;
    }
    setSaving(true);
    try {
      const id = await createListing({
        userId,
        carId: null,
        garageCarId: garageCarId ?? undefined,
        showCarStats: false,
        type: "car",
        title: (shownTitle || `${make} ${model} breaking`).slice(0, 120),
        description: description.trim(),
        price: null,
        photos,
        locationArea: shownArea,
        specs: { make: make.trim(), model: model.trim(), year: Number(year) || null },
        extras: {
          breaking: true,
          open_to_offers: false,
          open_to_swaps: false,
          ...(businessId ? { business_id: businessId, seller_type: "trade" } : {}),
        } as never,
      });
      try {
        await addBreakerParts(id, named);
      } catch {
        toast.error("Your advert is up but some parts didn't save. Add them on the advert.");
      }
      await queryClient.invalidateQueries({ queryKey: ["listings"] });
      toast.success("Your breaking advert is live");
      navigate({ to: "/marketplace/$listingId", params: { listingId: id } });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't post your advert");
    } finally {
      setSaving(false);
    }
  }

  const current = (garage ?? []).filter((c) => c.ownership_status !== "previous");
  return (
    <main
      className="mx-auto max-w-xl px-4 py-5"
      style={{ paddingBottom: "calc(7rem + var(--bottom-nav-offset, 0px))" }}
    >
      <h1 className="flex items-center gap-2 text-2xl font-bold">
        <Wrench className="size-6 text-primary" /> Breaking a car
      </h1>
      <p className="mt-1 text-sm text-muted-foreground">
        One advert for the car, every part under it. Tick parts off as they sell.
      </p>

      <Step n={1} title="Which car?">
        {current.length > 0 && (
          <div className="filter-scroll -mx-4 mb-3 flex gap-2 overflow-x-auto px-4 py-1">
            {current.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => pickCar(c.id)}
                className={`flex min-h-10 shrink-0 items-center gap-2 rounded-full border px-3 text-sm font-semibold ${garageCarId === c.id ? "border-primary bg-primary/10" : "border-border bg-card"}`}
              >
                <CarLogo make={c.make} className="size-5" /> {c.make} {c.model}
              </button>
            ))}
          </div>
        )}
        <div className="grid grid-cols-2 gap-2">
          <input
            list="breaking-makes"
            aria-label="Make"
            placeholder="Make (e.g. Audi)"
            value={make}
            onChange={(e) => {
              setMake(e.target.value);
              setGarageCarId(null);
            }}
            className={INPUT}
          />
          <datalist id="breaking-makes">
            {CAR_MAKES.map((m) => (
              <option key={m} value={m} />
            ))}
          </datalist>
          <input
            aria-label="Model"
            placeholder="Model (e.g. S3 8V)"
            value={model}
            onChange={(e) => setModel(e.target.value)}
            className={INPUT}
          />
          <input
            aria-label="Year"
            inputMode="numeric"
            placeholder="Year"
            value={year}
            onChange={(e) => setYear(e.target.value.replace(/\D/g, "").slice(0, 4))}
            className={INPUT}
          />
          <input
            aria-label="Area"
            placeholder="Town"
            value={shownArea}
            onChange={(e) => setArea(e.target.value)}
            className={INPUT}
          />
        </div>
        <input
          aria-label="Advert title"
          placeholder="Title"
          value={shownTitle}
          maxLength={120}
          onChange={(e) => {
            setTitle(e.target.value);
            setTitleTouched(true);
          }}
          className={`${INPUT} mt-2 font-semibold`}
        />
      </Step>

      <Step n={2} title="Photos">
        <div className="grid grid-cols-4 gap-2">
          {photos.map((url) => (
            <div key={url} className="relative aspect-square overflow-hidden rounded-xl bg-muted">
              <img src={url} alt="" className="size-full object-cover" />
              <button
                type="button"
                aria-label="Remove photo"
                onClick={() => setPhotos((p) => p.filter((u) => u !== url))}
                className="absolute right-1 top-1 flex size-6 items-center justify-center rounded-full bg-black/60 text-white"
              >
                <X className="size-3.5" />
              </button>
            </div>
          ))}
          {photos.length < MAX_CAR_LISTING_PHOTOS && (
            <label className="flex aspect-square cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-border text-xs text-muted-foreground">
              {uploading ? (
                <Loader2 className="size-5 animate-spin" />
              ) : (
                <Camera className="size-5" />
              )}
              Add
              <input type="file" accept="image/*" multiple className="sr-only" onChange={upload} />
            </label>
          )}
        </div>
      </Step>

      <Step n={3} title={`Parts${named.length ? ` (${named.length})` : ""}`}>
        <BreakerPartsEditor
          parts={parts}
          onChange={setParts}
          onTitle={(t) => {
            if (!titleTouched && !autoTitle) {
              setTitle(t);
              setTitleTouched(true);
            }
          }}
        />
      </Step>

      {(businesses ?? []).length > 0 && (
        <Step n={4} title="Post as">
          <div className="flex flex-wrap gap-2">
            {[
              { id: null as string | null, name: "Just me" },
              ...(businesses ?? []).map((b) => ({ id: b.id as string | null, name: b.name })),
            ].map((b) => (
              <button
                key={b.id ?? "me"}
                type="button"
                aria-pressed={businessId === b.id}
                onClick={() => setBusinessId(b.id)}
                className={`min-h-10 rounded-full border px-4 text-sm font-semibold ${businessId === b.id ? "border-primary bg-primary/10" : "border-border bg-card"}`}
              >
                {b.name}
              </button>
            ))}
          </div>
        </Step>
      )}

      <Step n={(businesses ?? []).length > 0 ? 5 : 4} title="Anything else? (optional)">
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={3}
          maxLength={2000}
          placeholder="Collection or postage, mileage, why it's being broken…"
          className="w-full rounded-xl border border-input bg-background p-3 text-sm"
        />
      </Step>

      {/* Sits just above the phone tab bar while it shows (and drops to the
          bottom when it slides away), so the tabs never take this tap. */}
      <div
        className="fixed inset-x-0 z-30 border-t border-border bg-background/95 p-3 backdrop-blur transition-[bottom] duration-300 ease-out motion-reduce:transition-none"
        style={{
          bottom: "var(--bottom-nav-offset, 0px)",
          // The tab bar already pads for the home indicator when it's showing.
          paddingBottom:
            "max(0.75rem, calc(env(safe-area-inset-bottom) - var(--bottom-nav-offset, 0px)))",
        }}
      >
        <button
          type="button"
          onClick={submit}
          disabled={saving || uploading}
          className="mx-auto flex min-h-12 w-full max-w-xl items-center justify-center gap-2 rounded-full bg-primary font-bold text-primary-foreground disabled:opacity-60"
        >
          {saving && <Loader2 className="size-4 animate-spin" />}
          Post with {named.length} part{named.length === 1 ? "" : "s"}
        </button>
      </div>
    </main>
  );
}

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <section className="mt-6">
      <h2 className="mb-2 flex items-center gap-2 text-base font-bold">
        <span className="flex size-6 items-center justify-center rounded-full bg-primary text-xs text-primary-foreground">
          {n}
        </span>
        {title}
      </h2>
      {children}
    </section>
  );
}
