import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { SwitchBanner } from "@/components/SwitchBanner";
import { CarLogo } from "@/components/CarLogo";
import { fetchGarage, type GarageCar } from "@/lib/garage";
import { createPost } from "@/lib/posts";
import { carName, parseSwitchPost, switchPostBody } from "@/lib/carSwitch";

/**
 * Offered after a member marks a car as no longer theirs. Nothing is posted
 * unless they pick their new car and tap Share.
 */
export function SwitchPostDialog({
  open,
  onOpenChange,
  oldCar,
  userId,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  oldCar: GarageCar;
  userId: string;
}) {
  const queryClient = useQueryClient();
  const [cars, setCars] = useState<GarageCar[] | null>(null);
  const [pick, setPick] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    let live = true;
    fetchGarage(userId)
      .then((all) => {
        if (!live) return;
        const current = all.filter((c) => c.id !== oldCar.id && c.ownership_status !== "previous");
        // fetchGarage is newest first, so the car they just added is picked.
        setCars(current);
        setPick(current[0]?.id ?? null);
      })
      .catch(() => live && setCars([]));
    return () => {
      live = false;
    };
  }, [open, userId, oldCar.id]);

  const newCar = cars?.find((c) => c.id === pick) ?? null;
  const preview = newCar ? parseSwitchPost(switchPostBody(oldCar, newCar)) : null;

  async function share() {
    if (!newCar) return;
    setBusy(true);
    try {
      await createPost({
        userId,
        body: switchPostBody(oldCar, newCar, note),
        postedAsGarageCarId: newCar.id,
      });
      queryClient.invalidateQueries({ queryKey: ["feed"] });
      toast.success("Switch shared");
      onOpenChange(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't share it");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Switched to a new car?</DialogTitle>
          <DialogDescription>
            Show people what you moved to. Only posted if you tap Share.
          </DialogDescription>
        </DialogHeader>
        {cars === null ? (
          <p className="py-4 text-center text-sm text-muted-foreground">Loading…</p>
        ) : cars.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Add your new car to your garage first, then tap the switch button on{" "}
            {carName(oldCar) || "this car"}.
          </p>
        ) : (
          <div className="space-y-3">
            {cars.length > 1 && (
              <div className="flex flex-wrap gap-2">
                {cars.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setPick(c.id)}
                    className={`flex min-h-10 items-center gap-2 rounded-full border px-3 text-sm font-semibold ${pick === c.id ? "border-primary bg-primary/10" : "border-border"}`}
                  >
                    <CarLogo make={c.make} className="size-5" />
                    {carName(c) || c.nickname}
                  </button>
                ))}
              </div>
            )}
            {preview && <SwitchBanner data={preview} />}
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value.slice(0, 280))}
              placeholder="Why the switch? (optional)"
              rows={2}
              className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => onOpenChange(false)}
                className="min-h-11 flex-1 rounded-full border border-border text-sm font-semibold"
              >
                Not now
              </button>
              <button
                type="button"
                onClick={share}
                disabled={busy || !newCar}
                className="min-h-11 flex-1 rounded-full bg-primary text-sm font-bold text-primary-foreground disabled:opacity-50"
              >
                {busy ? "Sharing…" : "Share"}
              </button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
