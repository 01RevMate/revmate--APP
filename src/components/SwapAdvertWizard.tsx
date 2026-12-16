import { CarLogo } from "@/components/CarLogo";
import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, CarFront, Check, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ListingPhotosEditor } from "@/components/ListingPhotosEditor";
import { createListing, fetchMySellableGarageCars, MAX_CAR_LISTING_PHOTOS } from "@/lib/listings";
import { fetchCarPhotos } from "@/lib/garage";
import { createPost, attachImagesToPost } from "@/lib/posts";
import { appendSwapTags, swapFields } from "@/lib/swaps";
import { SWAP_ADVERT_STEPS, swapAdvertValue, swapCarError, swapValueLabel } from "@/lib/swapAdvert";
import { CarDamageEditor, CarDamageDisplay } from "@/components/CarDamageMap";
import type { DamageMark } from "@/lib/carDamage";
import { parsePastedAdvert } from "@/lib/advertPaste";
import { clearPendingAdvert, readPendingAdvertDetails } from "@/lib/pendingAdvert";

export function SwapAdvertWizard({ userId, presetGarageCarId }: { userId: string; presetGarageCarId?: string | undefined }) {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [step, setStep] = useState(0);
  const [garageId, setGarageId] = useState("");
  const [make, setMake] = useState("");
  const [model, setModel] = useState("");
  const [year, setYear] = useState("");
  const [mileage, setMileage] = useState("");
  const [photos, setPhotos] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [choosing, setChoosing] = useState(false);
  const [valueMode, setValueMode] = useState<"open" | "guide">("open");
  const [value, setValue] = useState("");
  const [wanted, setWanted] = useState("");
  const [description, setDescription] = useState("");
  const [tags, setTags] = useState("");
  const [damage, setDamage] = useState<DamageMark[]>([]);
  const [share, setShare] = useState(true);
  const [busy, setBusy] = useState(false);
  const saving = useRef(false);
  const selection = useRef(0);
  const { data: cars, isLoading, isError, refetch } = useQuery({ queryKey: ["my-sellable-garage-cars", userId], queryFn: () => fetchMySellableGarageCars(userId) });
  const car = cars?.find((item) => item.id === garageId);
  const title = [year, make.trim(), model.trim()].filter(Boolean).join(" ");
  const wishes = wanted.trim() || "Open to ideas — show me what you’d swap.";

  // Came from revmate.co.uk/swap-free: use what they pasted there.
  useEffect(() => {
    const pending = readPendingAdvertDetails();
    if (!pending) return;
    const ad = pending.text.trim() ? parsePastedAdvert(pending.text) : null;
    if (pending.wanted.trim()) setWanted(pending.wanted.trim());
    if (ad) {
      setDescription(ad.description.slice(0, 4000));
      if (ad.mileage != null) setMileage(String(ad.mileage));
      const year = ad.headline?.match(/\b(19[5-9]\d|20[0-4]\d)\b/)?.[1];
      if (year) setYear(year);
      if (ad.price != null) { setValueMode("guide"); setValue(String(ad.price)); }
    }
    clearPendingAdvert();
    toast.success("We’ve added what you pasted. Pick your car, then check each step.");
  }, []);

  async function choose(id: string) {
    const current = ++selection.current;
    const picked = cars?.find((item) => item.id === id);
    setGarageId(id);
    setMake(picked?.make ?? ""); setModel(picked?.model ?? "");
    setYear(picked?.year ? String(picked.year) : ""); setMileage(picked?.mileage != null ? String(picked.mileage) : "");
    setPhotos(picked?.photo_url ? [picked.photo_url] : []);
    if (!picked) { setChoosing(false); return; }
    setChoosing(true);
    try {
      const existing = await fetchCarPhotos(id);
      if (selection.current === current) setPhotos([...new Set([picked.photo_url, ...existing.map((p) => p.photo_url)].filter((url): url is string => Boolean(url)))].slice(0, MAX_CAR_LISTING_PHOTOS));
    } catch { toast.warning("Couldn’t load extra garage photos. You can add them yourself."); }
    finally { if (selection.current === current) setChoosing(false); }
  }

  function next() {
    const error = step === 0 ? swapCarError(make, model, year, mileage) : step === 1 && photos.length === 0 ? "Add at least one photo." : null;
    if (error) return void toast.error(error);
    if (step === 2) { try { swapAdvertValue(valueMode, value); } catch (e) { return void toast.error(e instanceof Error ? e.message : "Check your guide value."); } }
    setStep((s) => Math.min(4, s + 1));
  }

  async function publish() {
    if (saving.current || uploading || choosing) return;
    const error = swapCarError(make, model, year, mileage);
    if (error || photos.length === 0) return void toast.error(error ?? "Add at least one photo.");
    let price: number | null;
    try { price = swapAdvertValue(valueMode, value); } catch (e) { return void toast.error(e instanceof Error ? e.message : "Check your value."); }
    const swap = swapFields({ open_to_swaps: true, swap_wanted: wishes });
    if (!swap.ok) return void toast.error(swap.error);
    saving.current = true; setBusy(true);
    try {
      const body = appendSwapTags(description.trim() || `${title} is up for swaps. ${wishes}`, tags);
      const id = await createListing({ userId, carId: car?.car_id ?? null, ...(garageId ? { garageCarId: garageId } : {}), showCarStats: Boolean(garageId), type: "car", title, description: body, price, mileage: Number(mileage), photos, damageMarks: damage, specs: { make: make.trim(), model: model.trim(), year: Number(year), ...(car ? { fuel_type: car.fuel_type, transmission: car.transmission } : {}) }, extras: { ...swap.fields, open_to_offers: false } });
      if (share) {
        try { const post = await createPost({ userId, body, category: "for_sale", listingId: id, ...(garageId ? { postedAsGarageCarId: garageId } : {}) }); await attachImagesToPost(post, photos.slice(0, 5)); }
        catch { toast.warning("Your swap is posted, but couldn’t be shared to Community."); }
      }
      await qc.invalidateQueries({ queryKey: ["listings"] });
      toast.success("Your car is in the swap feed");
      void navigate({ to: "/swaps" });
    } catch (e) { toast.error(e instanceof Error ? e.message : "Couldn’t post your swap. Your details are still here."); }
    finally { saving.current = false; setBusy(false); }
  }

  return (
    <main className="mx-auto max-w-xl px-4 py-6">
      <div className="mb-5 flex items-center justify-between gap-3"><h1 className="text-xl font-bold">Post a car swap</h1><Button variant="ghost" size="sm" asChild><Link to="/swaps">Cancel</Link></Button></div>
      <form className="overflow-hidden rounded-lg border border-border bg-card" onSubmit={(e) => { e.preventDefault(); step === 4 ? void publish() : next(); }}>
        <header className="border-b border-border px-5 py-4">
          <div className="flex items-center justify-between text-sm"><span className="font-semibold">Step {step + 1} of 5</span><span className="text-muted-foreground">{(step + 1) * 20}%</span></div>
          <div role="progressbar" aria-label="Swap advert progress" aria-valuenow={(step + 1) * 20} aria-valuemin={0} aria-valuemax={100} className="mt-3 grid grid-cols-5 gap-1.5">{SWAP_ADVERT_STEPS.map((name, i) => <span key={name} className={`h-1.5 rounded-full ${i <= step ? "bg-primary" : "bg-muted"}`} />)}</div>
          <h2 className="mt-4 text-lg font-semibold">{SWAP_ADVERT_STEPS[step]}</h2>
        </header>
        <div key={step} className="space-y-4 p-5 motion-safe:animate-in motion-safe:fade-in motion-safe:duration-200">
          {step === 0 && <>
            {isLoading ? <p className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin" /> Loading your cars…</p> : isError ? <Button type="button" variant="outline" onClick={() => void refetch()}>Reload your garage</Button> : <div className="grid grid-cols-2 gap-3">{cars?.map((item) => <button key={item.id} type="button" aria-pressed={garageId === item.id} onClick={() => void choose(item.id)} className={`relative overflow-hidden rounded-lg border-2 bg-card text-left transition ${garageId === item.id ? "border-primary" : "border-border"}`}><div className="relative aspect-[4/3] bg-muted">{item.photo_url ? <img src={item.photo_url} alt="" className="size-full object-cover" /> : <CarFront className="absolute inset-0 m-auto size-10 text-muted-foreground" />}<CarLogo make={item.make} className="absolute left-2 top-2 size-8" />{garageId === item.id && <span className="absolute right-2 top-2 rounded-full bg-primary p-1 text-primary-foreground"><Check className="size-4" /></span>}</div><p className="break-words p-2.5 text-sm font-semibold">{item.year} {item.make} {item.model}</p></button>)}</div>}
            <Button type="button" variant="outline" className="w-full" onClick={() => void choose("")}>Enter another car</Button>
            {presetGarageCarId && !garageId && cars?.some((item) => item.id === presetGarageCarId) && <Button type="button" variant="secondary" className="w-full" onClick={() => void choose(presetGarageCarId)}>Use the car you selected</Button>}
            <div className="grid grid-cols-2 gap-3"><Field label="Make"><Input aria-label="Make" value={make} onChange={(e) => { setMake(e.target.value); setGarageId(""); }} maxLength={50} placeholder="Ford" /></Field><Field label="Model"><Input aria-label="Model" value={model} onChange={(e) => { setModel(e.target.value); setGarageId(""); }} maxLength={60} placeholder="Fiesta" /></Field><Field label="Year"><Input aria-label="Year" inputMode="numeric" value={year} onChange={(e) => setYear(e.target.value)} maxLength={4} placeholder="2015" /></Field><Field label="Mileage"><Input aria-label="Mileage" inputMode="numeric" value={mileage} onChange={(e) => setMileage(e.target.value)} maxLength={7} placeholder="98000" /></Field></div>
          </>}
          {step === 1 && <ListingPhotosEditor userId={userId} photos={photos} onChange={setPhotos} max={MAX_CAR_LISTING_PHOTOS} guided onUploadingChange={setUploading} />}
          {step === 2 && <>
            <div className="grid gap-2"><Button type="button" variant={valueMode === "open" ? "secondary" : "outline"} className="h-auto justify-between whitespace-normal py-3" onClick={() => setValueMode("open")}>See what people offer{valueMode === "open" && <Check />}</Button><Button type="button" variant={valueMode === "guide" ? "secondary" : "outline"} className="h-auto justify-between whitespace-normal py-3" onClick={() => setValueMode("guide")}>I have a guide value{valueMode === "guide" && <Check />}</Button></div>
            {valueMode === "guide" && <Field label="Guide value (£)"><Input aria-label="Guide value" inputMode="numeric" value={value} onChange={(e) => setValue(e.target.value)} placeholder="5000" /><span className="block text-xs text-muted-foreground">A guide for swaps, not an asking price.</span></Field>}
            <Field label="Cars you’d swap for (optional)"><Textarea aria-label="Swap wishes" value={wanted} onChange={(e) => setWanted(e.target.value)} maxLength={600} rows={3} placeholder="Open to ideas, or a manual Golf / drift-ready BMW…" /></Field>
          </>}
          {step === 3 && <><Field label="Condition, modifications & history"><Textarea aria-label="Car description" value={description} onChange={(e) => setDescription(e.target.value)} maxLength={4000} rows={5} placeholder="MOT, service history, modifications and any faults…" /></Field><CarDamageEditor value={damage} onChange={setDamage} /><Field label="Tags (optional)"><Input aria-label="Swap tags" value={tags} onChange={(e) => setTags(e.target.value)} maxLength={160} placeholder="#manual #drift #golfr" /></Field><label className="flex items-center gap-3 rounded-md bg-muted p-3 text-sm"><input type="checkbox" checked={share} onChange={(e) => setShare(e.target.checked)} />Also share to Community</label></>}
          {step === 4 && <CarDamageDisplay value={damage} />}
          {step === 4 && <><div className="overflow-hidden rounded-md border border-border">{photos[0] && <img src={photos[0]} alt={title} className="aspect-[4/3] w-full object-cover" />}<div className="space-y-2 p-4"><h3 className="break-words text-lg font-semibold">{title}</h3><p className="text-sm text-muted-foreground">{Number(mileage).toLocaleString("en-GB")} miles · {photos.length} photos</p><p className="text-sm font-semibold text-primary">{swapValueLabel(valueMode === "open" ? null : Number(value.replace(/[£,\s]/g, "")))}</p><p className="whitespace-pre-wrap break-words text-sm">{wishes}</p><p className="whitespace-pre-wrap break-words text-sm text-muted-foreground">{appendSwapTags(description, tags)}</p></div></div><p className="rounded-md bg-muted p-3 text-xs text-muted-foreground">Invitations come to My swaps. You can approve, decline or discuss before agreeing anything. RevMate doesn’t hold money or guarantee a swap.</p></>}
        </div>
        <footer className="flex gap-3 border-t border-border p-4"><Button type="button" variant="outline" disabled={step === 0 || busy || uploading || choosing} onClick={() => setStep((s) => Math.max(0, s - 1))}><ArrowLeft /> Back</Button><Button type="submit" className="min-w-0 flex-1" disabled={busy || uploading || choosing}>{busy ? <><Loader2 className="animate-spin" />Posting…</> : uploading ? "Uploading photos…" : choosing ? "Loading photos…" : step === 4 ? "Post my swap" : <>Next<ArrowRight /></>}</Button></footer>
      </form>
    </main>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) { return <label className="block space-y-2"><span className="text-sm font-medium">{label}</span>{children}</label>; }