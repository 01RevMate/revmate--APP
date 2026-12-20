import { useEffect, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, ArrowLeftRight, ArrowRight, CarFront, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { fetchMySwapCars, parseCash, proposeSwap } from "@/lib/swapDeals";
import { ListingPhotosEditor } from "@/components/ListingPhotosEditor";
import { swapCarError } from "@/lib/swapAdvert";
import { noteSuggestion } from "@/lib/suggestedSwaps";

type Pick = {
  kind: "garage" | "listing" | "other";
  id: string | null;
  title: string;
  make?: string | null;
  model?: string | null;
  year?: number | null;
  mileage?: number | null;
  photo?: string | null;
  description?: string | null;
};

export function ProposeSwapButton({
  listingId,
  userId,
  onNeedSignIn,
  fromSuggested = false,
  autoOpen = false,
  onTap,
  onSent,
}: {
  listingId: string;
  userId: string | null;
  onNeedSignIn: () => void;
  fromSuggested?: boolean;
  /** Open straight away (back on the advert after joining to swap). */
  autoOpen?: boolean;
  onTap?: () => void;
  onSent?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const autoOpened = useRef(false);
  useEffect(() => {
    if (!autoOpen || !userId || autoOpened.current) return;
    autoOpened.current = true;
    setStep(0);
    setOpen(true);
  }, [autoOpen, userId]);
  const startCounted = useRef(false);
  const [pick, setPick] = useState<Pick | null>(null);
  const [make, setMake] = useState("");
  const [model, setModel] = useState("");
  const [year, setYear] = useState("");
  const [mileage, setMileage] = useState("");
  const [photos, setPhotos] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [step, setStep] = useState(0);
  const [details, setDetails] = useState("");
  const [cashDir, setCashDir] = useState<"none" | "me" | "them">("none");
  const [cash, setCash] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const sending = useRef(false);
  const navigate = useNavigate();
  const {
    data: cars,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ["my-swap-cars", userId],
    queryFn: () =>
      userId ? fetchMySwapCars(userId) : Promise.resolve({ garage: [], listings: [] }),
    enabled: open && !!userId,
  });
  const name = [year, make.trim(), model.trim()].filter(Boolean).join(" ");
  const carDetails = `${Number(mileage).toLocaleString("en-GB")} miles. ${details.trim()}`;

  function choose(o: Pick) {
    setPick(o);
    setMake(o.make ?? "");
    setModel(o.model ?? "");
    setYear(o.year ? String(o.year) : "");
    setMileage(o.mileage != null ? String(o.mileage) : "");
    setDetails(o.description?.slice(0, 850) ?? "");
    setPhotos([]);
  }
  function validCar() {
    const problem = swapCarError(make, model, year, mileage);
    if (problem) {
      toast.error(problem);
      return false;
    }
    if (!photos.length && !pick?.photo) {
      toast.error("Add a photo of your car.");
      return false;
    }
    if (details.trim().length < 10) {
      toast.error("Add a little about your car’s condition and modifications.");
      return false;
    }
    return true;
  }
  function next() {
    if (step === 0 && !validCar()) return;
    const amount = cashDir === "none" ? 0 : parseCash(cash);
    if (step === 1 && (amount === null || (cashDir !== "none" && amount <= 0)))
      return void toast.error("Enter a cash amount in pounds.");
    setStep((s) => Math.min(2, s + 1));
  }

  async function submit() {
    if (sending.current || uploading || !validCar()) return;
    const amount = cashDir === "none" ? 0 : parseCash(cash);
    if (amount === null || (cashDir !== "none" && amount <= 0))
      return void toast.error("Enter a cash amount in pounds.");
    sending.current = true;
    setBusy(true);
    try {
      const id = await proposeSwap({
        listingId,
        title: name,
        details: carDetails,
        note,
        photo: photos[0] ?? null,
        cash: cashDir === "them" ? -Math.abs(amount) : Math.abs(amount),
        offeredListing: pick?.kind === "listing" ? pick.id : null,
        offeredCar: pick?.kind === "garage" ? pick.id : null,
      });
      toast.success("Swap invitation sent");
      onSent?.();
      if (fromSuggested) noteSuggestion("offer_sent");
      setOpen(false);
      navigate({ to: "/deals/$dealId", params: { dealId: id } });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't propose the swap");
    } finally {
      sending.current = false;
      setBusy(false);
    }
  }

  const options: Pick[] = [
    ...(cars?.listings ?? [])
      .filter((l) => l.id !== listingId)
      .map((l) => ({ ...l, kind: "listing" as const, photo: l.photos?.[0] ?? null })),
    ...(cars?.garage ?? []).map((g) => ({
      ...g,
      kind: "garage" as const,
      photo: g.photo_url,
      title: [g.year, g.make, g.model].filter(Boolean).join(" "),
    })),
    { kind: "other", id: null, title: "Another car" },
  ];

  return (
    <>
      <Button
        size="lg"
        variant="secondary"
        className="w-full gap-2"
        onClick={() => {
          onTap?.();
          if (userId) {
            setStep(0);
            setOpen(true);
            if (fromSuggested && !startCounted.current) {
              startCounted.current = true;
              noteSuggestion("offer_start");
            }
          } else onNeedSignIn();
        }}
      >
        <ArrowLeftRight className="size-4" /> Swap with my car
      </Button>
      <Dialog
        open={open}
        onOpenChange={(value) => {
          if (!busy && !uploading) {
            setOpen(value);
            if (value) setStep(0);
          }
        }}
      >
        <DialogContent className="max-h-[85dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Send a swap invitation</DialogTitle>
            <DialogDescription>
              Step {step + 1} of 3 ·{" "}
              {step === 0 ? "Your car" : step === 1 ? "Your offer" : "Review invitation"}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            {step === 0 && (
              <div className="space-y-4">
                <p className="text-sm font-medium">Your car</p>
                {isLoading && <p className="text-sm text-muted-foreground">Loading your cars…</p>}
                {isError && (
                  <Button type="button" variant="outline" onClick={() => void refetch()}>
                    Reload your cars
                  </Button>
                )}
                <div className="grid gap-2">
                  {options.map((o) => (
                    <Button
                      key={`${o.kind}-${o.id}`}
                      type="button"
                      onClick={() => choose(o)}
                      variant={pick?.kind === o.kind && pick.id === o.id ? "secondary" : "outline"}
                      className="h-auto justify-start gap-3 whitespace-normal py-3 text-left"
                    >
                      {o.photo ? (
                        <img
                          src={o.photo}
                          alt=""
                          className="size-10 shrink-0 rounded-md object-cover"
                        />
                      ) : (
                        <CarFront className="size-5 shrink-0" />
                      )}
                      <span className="break-words">{o.title}</span>
                    </Button>
                  ))}
                </div>
                {!pick && (
                  <p className="text-sm text-muted-foreground">
                    Tap the car you'd swap. Not listed? Tap Another car.
                  </p>
                )}
                {pick && (
                  <>
                    <p className="border-t border-border pt-4 text-sm font-medium">
                      {pick.kind === "other" ? "Tell them about your car" : "Check the details"}
                    </p>
                    <div className="grid grid-cols-2 gap-3">
                      <label className="space-y-1 text-sm">
                        Make
                        <Input
                          aria-label="Your car make"
                          value={make}
                          onChange={(e) => setMake(e.target.value)}
                          maxLength={50}
                        />
                      </label>
                      <label className="space-y-1 text-sm">
                        Model
                        <Input
                          aria-label="Your car model"
                          value={model}
                          onChange={(e) => setModel(e.target.value)}
                          maxLength={60}
                        />
                      </label>
                      <label className="space-y-1 text-sm">
                        Year
                        <Input
                          aria-label="Your car year"
                          inputMode="numeric"
                          value={year}
                          onChange={(e) => setYear(e.target.value)}
                          maxLength={4}
                        />
                      </label>
                      <label className="space-y-1 text-sm">
                        Mileage
                        <Input
                          aria-label="Your car mileage"
                          inputMode="numeric"
                          value={mileage}
                          onChange={(e) => setMileage(e.target.value)}
                          maxLength={7}
                        />
                      </label>
                    </div>
                    <label className="block space-y-1.5">
                      <span className="text-sm font-medium">Mods, condition and history</span>
                      <Textarea
                        aria-label="Your car condition"
                        value={details}
                        onChange={(e) => setDetails(e.target.value)}
                        maxLength={850}
                        rows={3}
                        placeholder="Coilovers, BBS wheels, full MOT, any faults…"
                      />
                    </label>
                    {pick?.photo && photos.length === 0 && (
                      <img
                        src={pick.photo}
                        alt="Selected car"
                        className="aspect-[4/3] w-full rounded-md object-cover"
                      />
                    )}
                    {userId && (
                      <ListingPhotosEditor
                        userId={userId}
                        photos={photos}
                        onChange={setPhotos}
                        max={1}
                        guided
                        onUploadingChange={setUploading}
                      />
                    )}
                  </>
                )}
              </div>
            )}
            {step === 1 && (
              <div className="space-y-4">
                <p className="text-sm font-medium">Cash</p>
                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      ["none", "Straight swap"],
                      ["me", "I add cash"],
                      ["them", "They add cash"],
                    ] as const
                  ).map(([v, l]) => (
                    <Button
                      key={v}
                      type="button"
                      onClick={() => setCashDir(v)}
                      variant={cashDir === v ? "secondary" : "outline"}
                      size="sm"
                    >
                      {l}
                    </Button>
                  ))}
                </div>
                {cashDir !== "none" && (
                  <Input
                    inputMode="numeric"
                    value={cash}
                    onChange={(e) => setCash(e.target.value)}
                    placeholder="£ amount"
                  />
                )}
                <label className="block space-y-1.5">
                  <span className="text-sm font-medium">Message & tags (optional)</span>
                  <Textarea
                    aria-label="Invitation message"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    maxLength={500}
                    rows={3}
                    placeholder="Would you consider my car? Happy to discuss. #manual"
                  />
                </label>
              </div>
            )}
            {step === 2 && (
              <div className="space-y-3 rounded-md border border-border p-3">
                {(photos[0] || pick?.photo) && (
                  <img
                    src={photos[0] || pick?.photo || ""}
                    alt={name}
                    className="aspect-[4/3] w-full rounded-md object-cover"
                  />
                )}
                <h3 className="break-words font-semibold">{name}</h3>
                <p className="whitespace-pre-wrap break-words text-sm">{carDetails}</p>
                <p className="text-sm font-semibold">
                  {cashDir === "none"
                    ? "Straight swap"
                    : `${cashDir === "me" ? "You add" : "They add"} £${parseCash(cash)?.toLocaleString("en-GB")}`}
                </p>
                {note && <p className="whitespace-pre-wrap break-words text-sm">{note}</p>}
                <p className="text-xs text-muted-foreground">
                  The owner can approve, decline or discuss. Sending this invitation does not
                  finalise a swap. RevMate doesn’t hold money or guarantee swaps.
                </p>
              </div>
            )}
            <div className="flex gap-2">
              <Button
                variant="outline"
                disabled={step === 0 || busy || uploading}
                onClick={() => setStep((s) => s - 1)}
              >
                <ArrowLeft />
                Back
              </Button>
              <Button
                className="flex-1"
                disabled={busy || uploading}
                onClick={() => (step === 2 ? void submit() : next())}
              >
                {busy ? (
                  <>
                    <Loader2 className="animate-spin" />
                    Sending…
                  </>
                ) : step === 2 ? (
                  "Send invitation"
                ) : (
                  <>
                    Next
                    <ArrowRight />
                  </>
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
