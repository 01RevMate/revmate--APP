import { useEffect, useState } from "react";
import { ArrowLeftRight, BadgePoundSterling } from "lucide-react";
import { parsePastedAdvert } from "@/lib/advertPaste";
import {
  isAdvertSignup,
  readPendingAdvertDetails,
  type PendingAdvert,
} from "@/lib/pendingAdvert";
import { FUEL_LABELS, TRANSMISSION_LABELS } from "@/lib/vehicleSpecs";

/**
 * Shown while someone joins from a sell or swap link: the advert they started,
 * and a promise that they'll come straight back to it. Reads this device only.
 */
export function PendingAdvertPreview({
  redirect,
  joined = false,
}: {
  redirect: string | undefined;
  /** On the confirm-your-email screen they have already joined. */
  joined?: boolean;
}) {
  const [draft, setDraft] = useState<PendingAdvert | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const saved = readPendingAdvertDetails();
    // Only the draft for this journey: a saved swap never shows on a sell sign-up.
    const wantsSwap = /swap=true/.test(redirect ?? "");
    setDraft(saved && (saved.kind === "swap") === wantsSwap ? saved : null);
    setReady(true);
  }, [redirect]);

  // Only when this sign-up leads back to posting the advert. Joining for
  // anything else (a business, messages…) never shows a saved car.
  const fromLink = isAdvertSignup(redirect);
  if (!ready || !fromLink) return null;

  const swap = draft ? draft.kind === "swap" : /swap=true/.test(redirect ?? "");
  const ad = draft?.text.trim() ? parsePastedAdvert(draft.text) : null;
  const facts = ad
    ? [
        ad.price != null ? `£${ad.price.toLocaleString("en-GB")}` : null,
        ad.mileage != null ? `${ad.mileage.toLocaleString("en-GB")} miles` : null,
        ad.fuel_type ? FUEL_LABELS[ad.fuel_type] : null,
        ad.transmission ? TRANSMISSION_LABELS[ad.transmission] : null,
      ].filter((f): f is string => !!f)
    : [];
  const Icon = swap ? ArrowLeftRight : BadgePoundSterling;

  return (
    <section
      aria-label="Your advert"
      className="mt-5 rounded-2xl border border-border bg-card p-4 shadow-sm dark:shadow-[0_0_24px_-12px_rgba(255,255,255,0.25)]"
    >
      <p className="flex items-center gap-2 text-sm font-semibold">
        <span
          className={`flex size-7 items-center justify-center rounded-full text-white ${swap ? "bg-emerald-500" : "bg-[#0a84ff]"}`}
        >
          <Icon className="size-4" aria-hidden />
        </span>
        {draft
          ? swap
            ? "Your swap advert is saved"
            : "Your advert is saved"
          : swap
            ? "Swap your car"
            : "Sell your car"}
      </p>
      {ad?.headline && <p className="mt-2 break-words text-sm font-medium">{ad.headline}</p>}
      {facts.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {facts.map((f) => (
            <span key={f} className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium">
              {f}
            </span>
          ))}
        </div>
      )}
      {draft?.wanted.trim() && (
        <p className="mt-2 break-words text-sm">
          <span className="text-muted-foreground">Swap for: </span>
          {draft.wanted.trim()}
        </p>
      )}
      <p className="mt-2 text-xs text-muted-foreground">
        {joined
          ? "Once you've confirmed, you'll go straight back to finish it. Nothing is posted until you tap Post."
          : "Join free and you'll go straight back to finish it. Nothing is posted until you tap Post."}
      </p>
    </section>
  );
}
