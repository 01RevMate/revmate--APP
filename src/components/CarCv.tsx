import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ClipboardList, Pencil } from "lucide-react";
import { setListingCv } from "@/lib/growth";

/**
 * Car CV on a car advert: "Known issues" and "Recent work", written by the
 * seller. Being upfront builds trust. Buyers only see it once it's filled in.
 */
export function CarCv({
  listingId,
  knownIssues,
  recentWork,
  isOwner,
}: {
  listingId: string;
  knownIssues: string | null | undefined;
  recentWork: string | null | undefined;
  isOwner: boolean;
}) {
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [issues, setIssues] = useState(knownIssues ?? "");
  const [work, setWork] = useState(recentWork ?? "");
  const [busy, setBusy] = useState(false);
  const has = !!(knownIssues?.trim() || recentWork?.trim());
  if (!has && !isOwner) return null;

  async function save() {
    setBusy(true);
    try {
      await setListingCv(listingId, issues, work);
      await queryClient.invalidateQueries({ queryKey: ["listing", listingId] });
      toast.success("Car CV saved");
      setEditing(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't save");
    } finally {
      setBusy(false);
    }
  }

  if (editing) {
    return (
      <section className="mt-6 space-y-3 rounded-xl border border-border bg-card p-4">
        <h2 className="text-lg font-semibold">Car CV</h2>
        <label className="block text-sm font-semibold">
          Known issues
          <textarea
            value={issues}
            onChange={(e) => setIssues(e.target.value.slice(0, 600))}
            rows={3}
            placeholder="e.g. Small dent on rear bumper, aircon needs a regas"
            className="mt-1 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm font-normal"
          />
        </label>
        <label className="block text-sm font-semibold">
          Recent work
          <textarea
            value={work}
            onChange={(e) => setWork(e.target.value.slice(0, 600))}
            rows={3}
            placeholder="e.g. Cambelt and water pump at 80k, 4 new tyres"
            className="mt-1 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm font-normal"
          />
        </label>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setEditing(false)}
            className="min-h-11 flex-1 rounded-full border border-border text-sm font-semibold"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => void save()}
            disabled={busy}
            className="min-h-11 flex-1 rounded-full bg-primary text-sm font-bold text-primary-foreground disabled:opacity-50"
          >
            {busy ? "Saving…" : "Save"}
          </button>
        </div>
      </section>
    );
  }

  if (!has) {
    return (
      <button
        type="button"
        onClick={() => setEditing(true)}
        className="mt-6 flex w-full items-center gap-3 rounded-xl border border-dashed border-border p-4 text-left"
      >
        <ClipboardList className="size-5 shrink-0 text-primary" aria-hidden />
        <span className="text-sm">
          <span className="font-semibold">Add a Car CV.</span>{" "}
          <span className="text-muted-foreground">
            Known issues and recent work. Honest adverts get more replies.
          </span>
        </span>
      </button>
    );
  }

  return (
    <section className="mt-6 rounded-xl border border-border bg-card p-4 sm:p-5">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">Car CV</h2>
        {isOwner && (
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="flex min-h-9 items-center gap-1 text-sm font-semibold text-primary"
          >
            <Pencil className="size-3.5" /> Edit
          </button>
        )}
      </div>
      {recentWork?.trim() && (
        <div className="mt-3">
          <h3 className="text-sm font-semibold text-emerald-600">Recent work</h3>
          <p className="mt-1 whitespace-pre-wrap break-words text-[15px]">{recentWork}</p>
        </div>
      )}
      {knownIssues?.trim() && (
        <div className="mt-3">
          <h3 className="text-sm font-semibold text-amber-600">Known issues</h3>
          <p className="mt-1 whitespace-pre-wrap break-words text-[15px]">{knownIssues}</p>
        </div>
      )}
    </section>
  );
}
