import { useState } from "react";
import { Check, Loader2 } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  REASON_LABELS,
  blockProfile,
  reportContent,
  type ReportReason,
  type ReportTarget,
} from "@/lib/moderation";

const NOUN: Record<ReportTarget, string> = {
  profile: "profile",
  comment: "comment",
  story: "Pit Stop",
};
const REASONS = Object.keys(REASON_LABELS) as ReportReason[];

/**
 * Report a profile, comment or Pit Stop (story, SQL 0117). Only the reason and the
 * reporter's own words are sent; who's being reported is worked out by the
 * database. Optionally blocks them too, using the existing block list.
 */
export function ReportSheet({
  open,
  onOpenChange,
  type,
  targetId,
  me,
  authorId,
  authorName,
  offerBlock = true,
  onBlocked,
  className = "",
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  type: ReportTarget;
  targetId: string;
  me: string;
  authorId: string;
  authorName: string;
  /** Hide the block option when they're already blocked. */
  offerBlock?: boolean;
  onBlocked?: () => void;
  /** e.g. "z-[100]" to sit above a full-screen viewer. */
  className?: string;
}) {
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [details, setDetails] = useState("");
  const [alsoBlock, setAlsoBlock] = useState(false);
  const [busy, setBusy] = useState(false);

  function close(next: boolean) {
    onOpenChange(next);
    if (!next) {
      setReason(null);
      setDetails("");
      setAlsoBlock(false);
    }
  }

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!reason) return;
    setBusy(true);
    try {
      const result = await reportContent(type, targetId, reason, details);
      let blocked = false;
      if (alsoBlock) {
        try {
          await blockProfile(me, authorId);
          blocked = true;
          onBlocked?.();
        } catch {
          toast.error(
            `Report sent, but blocking ${authorName} didn't work. Try again from their profile.`,
          );
        }
      }
      toast.success(
        result === "already"
          ? `You've already reported this ${NOUN[type]}. The RevMate team will look at it.`
          : `Thanks. The RevMate team will review this ${NOUN[type]}${blocked ? ` and you've blocked ${authorName}` : ""}.`,
      );
      close(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't send the report");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent variant="sheet" className={`sm:max-w-md ${className}`}>
        <DialogHeader>
          <DialogTitle>Report this {NOUN[type]}</DialogTitle>
          <DialogDescription>{authorName} won&apos;t be told who reported them.</DialogDescription>
        </DialogHeader>
        <form onSubmit={send} className="space-y-4">
          <fieldset>
            <legend className="sr-only">Reason</legend>
            <div className="divide-y overflow-hidden rounded-2xl border">
              {REASONS.map((r) => (
                <label
                  key={r}
                  className="flex min-h-11 cursor-pointer items-center justify-between gap-3 px-4 py-2.5 text-sm has-[:focus-visible]:bg-muted"
                >
                  <span>{REASON_LABELS[r]}</span>
                  <input
                    type="radio"
                    name="report-reason"
                    value={r}
                    checked={reason === r}
                    onChange={() => setReason(r)}
                    className="sr-only"
                  />
                  <Check
                    aria-hidden
                    className={`size-4 shrink-0 text-primary ${reason === r ? "" : "invisible"}`}
                  />
                </label>
              ))}
            </div>
          </fieldset>
          <label className="block space-y-1.5">
            <span className="text-sm font-medium">Anything else? (optional)</span>
            <textarea
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              maxLength={500}
              rows={2}
              className="w-full resize-none rounded-xl border border-input bg-background px-3 py-2.5 text-[16px] sm:text-sm"
            />
          </label>
          {offerBlock && (
            <label className="flex min-h-11 items-center gap-3 text-sm">
              <input
                type="checkbox"
                checked={alsoBlock}
                onChange={(e) => setAlsoBlock(e.target.checked)}
                className="size-5 accent-primary"
              />
              Also block {authorName}
            </label>
          )}
          <button
            type="submit"
            disabled={!reason || busy}
            className="flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-destructive text-[15px] font-semibold text-destructive-foreground disabled:opacity-50"
          >
            {busy && <Loader2 className="size-4 animate-spin" />}
            Send report
          </button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
