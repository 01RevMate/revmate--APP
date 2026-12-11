import { useEffect, useState } from "react";
import { Loader2, LocateFixed, MapPin, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { describeLocationError } from "@/lib/geolocation";
import { getCurrentArea } from "@/lib/locationArea";
import { lookupDistrict, type PlaceFix } from "@/lib/marketDeals";
import { useMyArea, useSaveMyArea } from "@/lib/myArea";

/** Set the same private postcode district without sending members into Settings. */
export function SetAreaDialog({
  userId,
  open,
  onOpenChange,
  onSaved,
}: {
  userId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved?: (place: PlaceFix) => void;
}) {
  const { district } = useMyArea();
  const saveArea = useSaveMyArea(userId);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState<"postcode" | "location" | "remove" | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (open) {
      setText(district ?? "");
      setError("");
    }
  }, [open, district]);

  async function save(place: PlaceFix) {
    await saveArea(place);
    setText(place.district);
    toast.success(`Area set to ${place.district}${place.town ? ` (${place.town})` : ""}`);
    onSaved?.(place);
    onOpenChange(false);
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy("postcode");
    setError("");
    try {
      await save(await lookupDistrict(text));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't save your area.");
    } finally {
      setBusy(null);
    }
  }

  async function locate() {
    setBusy("location");
    setError("");
    try {
      await save(await getCurrentArea());
    } catch (err) {
      const problem = describeLocationError(err);
      setError(problem.help);
    } finally {
      setBusy(null);
    }
  }

  async function remove() {
    setBusy("remove");
    setError("");
    try {
      await saveArea(null);
      setText("");
      toast.success("Area removed");
      onOpenChange(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't remove your area.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[calc(100%-2rem)] rounded-2xl sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Set your area</DialogTitle>
          <DialogDescription>
            See rough distances nearby. Only your postcode area, like LA3, is saved; other members
            never see it.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-2">
          <Button type="button" className="w-full" onClick={() => void locate()} disabled={!!busy}>
            {busy === "location" ? <Loader2 className="animate-spin" /> : <LocateFixed />}
            {busy === "location" ? "Finding your area…" : "Use my location"}
          </Button>
          <p className="text-xs text-muted-foreground">
            Your browser will ask for permission. Choose <strong>Allow while using the site</strong>.
            Your precise position is not saved.
          </p>
        </div>

        <div className="flex items-center gap-3 text-xs text-muted-foreground">
          <span className="h-px flex-1 bg-border" />
          or enter a postcode
          <span className="h-px flex-1 bg-border" />
        </div>

        <form onSubmit={submit} className="space-y-3">
          <label className="block space-y-1.5 text-sm font-medium">
            Postcode or area
            <input
              value={text}
              onChange={(event) => setText(event.target.value)}
              placeholder="e.g. LA3 1AB or LA3"
              maxLength={8}
              autoComplete="postal-code"
              className="h-11 w-full rounded-md border border-input bg-background px-3 text-base uppercase placeholder:normal-case"
            />
          </label>
          <Button type="submit" className="w-full" disabled={!!busy || !text.trim()}>
            {busy === "postcode" ? <Loader2 className="animate-spin" /> : <MapPin />}
            Save area
          </Button>
        </form>

        {error && <p role="alert" className="text-sm text-muted-foreground">{error}</p>}

        {district && (
          <Button type="button" variant="ghost" className="w-full" onClick={() => void remove()} disabled={!!busy}>
            {busy === "remove" ? <Loader2 className="animate-spin" /> : <Trash2 />}
            Remove saved area
          </Button>
        )}
      </DialogContent>
    </Dialog>
  );
}
