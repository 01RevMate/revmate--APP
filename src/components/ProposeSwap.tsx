import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeftRight } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { fetchMySwapCars, parseCash, proposeSwap } from "@/lib/swapDeals";

type Pick = { kind: "garage" | "listing" | "other"; id: string | null; title: string };

export function ProposeSwapButton({ listingId, userId, onNeedSignIn }: { listingId: string; userId: string | null; onNeedSignIn: () => void }) {
  const [open, setOpen] = useState(false);
  const [pick, setPick] = useState<Pick | null>(null);
  const [title, setTitle] = useState("");
  const [details, setDetails] = useState("");
  const [cashDir, setCashDir] = useState<"none" | "me" | "them">("none");
  const [cash, setCash] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const { data: cars } = useQuery({ queryKey: ["my-swap-cars", userId], queryFn: () => fetchMySwapCars(userId!), enabled: open && !!userId });

  async function submit() {
    const amount = cashDir === "none" ? 0 : parseCash(cash);
    if (amount === null || (cashDir !== "none" && amount <= 0)) return void toast.error("Enter a cash amount in pounds.");
    const name = (pick?.kind === "other" ? title : pick?.title ?? "").trim();
    if (name.length < 2) return void toast.error("Pick or name the car you're offering.");
    setBusy(true);
    try {
      const id = await proposeSwap({
        listingId, title: name, details, note,
        cash: cashDir === "them" ? -Math.abs(amount) : Math.abs(amount),
        offeredListing: pick?.kind === "listing" ? pick.id : null,
        offeredCar: pick?.kind === "garage" ? pick.id : null,
      });
      toast.success("Swap proposed");
      setOpen(false);
      navigate({ to: "/deals/$dealId", params: { dealId: id } });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't propose the swap");
    } finally { setBusy(false); }
  }

  const options: Pick[] = [
    ...(cars?.listings ?? []).map((l) => ({ kind: "listing" as const, id: l.id, title: l.title })),
    ...(cars?.garage ?? []).map((g) => ({ kind: "garage" as const, id: g.id, title: [g.year, g.make, g.model].filter(Boolean).join(" ") })),
    { kind: "other", id: null, title: "Another car" },
  ];

  return (
    <>
      <Button size="lg" variant="secondary" className="w-full gap-2" onClick={() => (userId ? setOpen(true) : onNeedSignIn())}>
        <ArrowLeftRight className="size-4" /> Propose a swap
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[85dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Propose a swap</DialogTitle>
            <DialogDescription>Pick your car, add cash either way if needed. The owner can accept, counter or decline.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <p className="text-sm font-medium">Your car</p>
              <div className="flex flex-wrap gap-2">
                {options.map((o) => (
                  <button key={`${o.kind}-${o.id}`} type="button" onClick={() => setPick(o)}
                    className={`rounded-full px-3 py-1.5 text-sm ${pick?.kind === o.kind && pick.id === o.id ? "bg-primary text-primary-foreground" : "bg-muted"}`}>
                    {o.title}
                  </button>
                ))}
              </div>
              {pick?.kind === "other" && <Input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} placeholder="E.g. 2004 BMW E46 330Ci" />}
            </div>
            <label className="block space-y-1.5">
              <span className="text-sm font-medium">Mileage, mods and condition</span>
              <Textarea value={details} onChange={(e) => setDetails(e.target.value)} maxLength={1000} rows={3} placeholder="98k miles, coilovers, BBS wheels, full MOT" />
            </label>
            <div className="space-y-2">
              <p className="text-sm font-medium">Cash</p>
              <div className="flex flex-wrap gap-2">
                {([["none", "Straight swap"], ["me", "I add cash"], ["them", "They add cash"]] as const).map(([v, l]) => (
                  <button key={v} type="button" onClick={() => setCashDir(v)} className={`rounded-full px-3 py-1.5 text-sm ${cashDir === v ? "bg-primary text-primary-foreground" : "bg-muted"}`}>{l}</button>
                ))}
              </div>
              {cashDir !== "none" && <Input inputMode="numeric" value={cash} onChange={(e) => setCash(e.target.value)} placeholder="£ amount" />}
            </div>
            <label className="block space-y-1.5">
              <span className="text-sm font-medium">Note (optional)</span>
              <Textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} rows={2} />
            </label>
            <p className="text-xs text-muted-foreground">Swaps are arranged between members. RevMate doesn’t hold money or guarantee swaps.</p>
            <Button className="w-full" disabled={busy} onClick={submit}>{busy ? "Sending…" : "Send proposal"}</Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
