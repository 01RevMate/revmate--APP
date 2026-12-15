import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { Loader2, Truck, Wrench } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { useAuthModal } from "@/hooks/useAuthModal";
import {
  OUTCOMES,
  outcomeOf,
  reportCharger,
  statusLine,
  undoChargerReport,
  type ChargerOutcome,
  type ChargerStatus,
} from "@/lib/chargerReports";
import { helpFor } from "@/lib/evHelp";
import { EmojiIcon } from "@/components/EmojiIcon";

/**
 * On a charger: what RevMate drivers said recently, "How did it go?" in one tap, and the quick fixes
 * for whatever went wrong. Reports are anonymous to everyone else.
 */
export function ChargerReportPanel({
  chargerId,
  status,
  enabled,
}: {
  chargerId: string;
  status: ChargerStatus | undefined;
  /** The check-ins update (0092) is installed; quick fixes show either way. */
  enabled: boolean;
}) {
  const { user } = useAuth();
  const { open: openAuthModal } = useAuthModal();
  const queryClient = useQueryClient();
  const [sending, setSending] = useState<ChargerOutcome | null>(null);
  const [sent, setSent] = useState<ChargerOutcome | null>(null);
  const [help, setHelp] = useState<ChargerOutcome | null>(null);
  const line = statusLine(status);
  const shownHelp = helpFor(help ?? (sent && sent !== "worked" ? sent : null));

  async function report(outcome: ChargerOutcome) {
    if (!user)
      return openAuthModal("Create a free account to tell other drivers how this charger went.");
    setSending(outcome);
    try {
      await reportCharger(chargerId, outcome);
      setSent(outcome);
      toast.success(
        outcome === "worked"
          ? "Thanks! Other drivers will see it worked."
          : "Thanks for warning other drivers.",
      );
      void queryClient.invalidateQueries({ queryKey: ["charger-status"] });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't send that");
    } finally {
      setSending(null);
    }
  }

  return (
    <div className="mt-3 rounded-2xl bg-muted/50 p-3">
      {enabled && line && (
        <p
          className={`text-sm font-semibold ${line.tone === "good" ? "text-emerald-700 dark:text-emerald-400" : line.tone === "bad" ? "text-destructive" : "text-muted-foreground"}`}
        >
          {line.text}
          {status && status.problems_24h > 1 && (
            <span className="font-normal text-muted-foreground">
              {" "}
              · {status.problems_24h} problems today
            </span>
          )}
        </p>
      )}
      {enabled && (
        <>
          <p className="mt-1 text-sm font-semibold">
            {sent ? "Thanks for reporting" : "Been here? How did it go?"}
            {sent && user && (
              <button
                type="button"
                className="ml-2 text-xs font-semibold text-muted-foreground underline"
                onClick={async () => {
                  try {
                    await undoChargerReport(chargerId, user.id);
                    setSent(null);
                    void queryClient.invalidateQueries({ queryKey: ["charger-status"] });
                  } catch (err) {
                    toast.error(err instanceof Error ? err.message : "Couldn't undo that");
                  }
                }}
              >
                Undo
              </button>
            )}
          </p>
          {!sent && (
            <div className="mt-2 flex flex-wrap gap-1.5" role="group" aria-label="How did it go?">
              {OUTCOMES.map((o) => (
                <button
                  key={o.id}
                  type="button"
                  disabled={!!sending}
                  onClick={() => void report(o.id)}
                  className="inline-flex min-h-9 items-center gap-1 rounded-full border border-input bg-background px-3 text-xs font-semibold hover:bg-accent disabled:opacity-60"
                >
                  {sending === o.id ? (
                    <Loader2 className="size-3.5 animate-spin" aria-hidden />
                  ) : (
                    <EmojiIcon emoji={o.emoji} className="size-3.5" />
                  )}
                  {o.short}
                </button>
              ))}
            </div>
          )}
          <p className="mt-1.5 text-[11px] text-muted-foreground">
            Anonymous: other drivers see what happened and roughly when, never who said it.
          </p>
        </>
      )}

      <div className="mt-2 flex flex-wrap gap-1.5">
        <span className="self-center text-xs font-semibold text-muted-foreground">
          Having trouble?
        </span>
        {(["payment", "wont_start", "slow"] as const).map((id) => (
          <button
            key={id}
            type="button"
            aria-pressed={help === id}
            onClick={() => setHelp(help === id ? null : id)}
            className={`min-h-8 rounded-full px-2.5 text-xs font-semibold ${help === id ? "bg-foreground text-background" : "bg-background ring-1 ring-input"}`}
          >
            {outcomeOf(id)?.short}
          </button>
        ))}
      </div>
      {shownHelp && (
        <div className="mt-2 rounded-xl bg-background p-3 text-sm">
          <p className="font-semibold">{shownHelp.title}</p>
          <ol className="mt-1.5 list-decimal space-y-1 pl-5">
            {shownHelp.steps.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ol>
        </div>
      )}
      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs font-semibold">
        <Link
          to="/ev-help"
          className="inline-flex items-center gap-1 text-primary underline-offset-2 hover:underline"
        >
          <Wrench className="size-3.5" aria-hidden /> EV help
        </Link>
        <Link
          to="/businesses"
          search={{ need: "recovery", q: "EV" }}
          className="inline-flex items-center gap-1 text-primary underline-offset-2 hover:underline"
        >
          <Truck className="size-3.5" aria-hidden /> EV recovery
        </Link>
      </div>
    </div>
  );
}
