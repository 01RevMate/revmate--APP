import { ExternalLink, ShieldCheck } from "lucide-react";

/**
 * Two plain safety lines and the free gov.uk MOT history check. Never claims
 * RevMate guarantees anything: it's advice, the same a bank would give.
 */
export function BuySafely({ isCar }: { isCar: boolean }) {
  return (
    <div className="mt-6 rounded-2xl bg-emerald-600/5 p-3 text-sm">
      <p className="flex items-center gap-1.5 font-semibold">
        <ShieldCheck className="size-4 text-emerald-600" aria-hidden /> Buy safely
      </p>
      <ul className="mt-1.5 space-y-1 text-muted-foreground">
        <li>
          {isCar
            ? "See the car and its V5C logbook before you pay anything."
            : "See it or pay on collection where you can."}
        </li>
        <li>Never pay a deposit to someone you haven't met. Keep chats in RevMate.</li>
      </ul>
      {isCar && (
        <a
          href="https://www.gov.uk/check-mot-history"
          target="_blank"
          rel="noreferrer"
          className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-emerald-700 dark:text-emerald-400"
        >
          Check its MOT history free on gov.uk <ExternalLink className="size-3.5" aria-hidden />
        </a>
      )}
    </div>
  );
}
