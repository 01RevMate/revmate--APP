import { useState } from "react";
import { Copy, Share2, X } from "lucide-react";
import { toast } from "sonner";
import { absoluteUrl } from "@/lib/seo";
import { shareName, sharePriceLine, viewsHeadline } from "@/lib/listingShare";
import type { ShareCandidate } from "@/lib/shareNudge";
import { recordShare } from "@/lib/contentStats";

/**
 * The day after posting: one small card on Home with the advert's real view
 * count and a Share button. Closing it (X) or sharing hides it for good.
 */
export function ShareAdvertCard({ ad, onDone }: { ad: ShareCandidate; onDone: () => void }) {
  const [options, setOptions] = useState(false);
  // ?via=sh lets Admin → Marketing count visits from members sharing.
  const url = absoluteUrl(`/marketplace/${ad.id}?via=sh`);
  const text = `${shareName(ad)} · ${sharePriceLine(ad)} on RevMate`;
  const photo = ad.photos?.find((p) => /^https?:\/\//.test(p));

  async function share() {
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({ title: shareName(ad), text, url });
        recordShare("listing", ad.id);
        onDone();
      } catch {
        // Cancelled: keep the card so they can try again.
      }
      return;
    }
    setOptions(true);
  }

  function openShare(href: string) {
    window.open(href, "_blank", "noopener,noreferrer");
    recordShare("listing", ad.id);
    onDone();
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Link copied. Paste it into your car groups.");
      recordShare("listing", ad.id);
      onDone();
    } catch {
      toast.error("Couldn't copy the link.");
    }
  }

  return (
    <section
      aria-label="Share your advert"
      className="px-3 pt-2 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-top-1"
    >
      <div className="mx-auto max-w-2xl rounded-2xl border border-border/60 bg-card/80 px-3 py-2.5 shadow-sm backdrop-blur-xl dark:shadow-[0_0_24px_-10px_rgba(255,255,255,0.3)]">
        <div className="flex items-center gap-3">
          {photo ? (
            <img
              src={photo}
              alt=""
              className="size-10 shrink-0 rounded-xl object-cover"
              loading="lazy"
            />
          ) : (
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Share2 className="size-4" aria-hidden />
            </span>
          )}
          <div className="min-w-0 flex-1">
            <p className="line-clamp-2 text-sm font-semibold leading-snug">{viewsHeadline(ad)}</p>
            <p className="line-clamp-1 text-xs text-muted-foreground">
              Share it in your car groups
            </p>
          </div>
          {!options && (
            <button
              type="button"
              onClick={() => void share()}
              className="inline-flex min-h-8 shrink-0 items-center gap-1.5 rounded-full bg-primary px-3.5 text-sm font-semibold text-primary-foreground"
            >
              <Share2 className="size-3.5" aria-hidden />
              Share
            </button>
          )}
          <button
            type="button"
            onClick={onDone}
            aria-label="Close"
            className="flex size-8 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-accent"
          >
            <X className="size-4" aria-hidden />
          </button>
        </div>
        {options && (
          <div className="mt-2.5 grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() =>
                openShare(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`)
              }
              className="min-h-9 rounded-full bg-[#0a84ff] text-sm font-semibold text-white"
            >
              Facebook
            </button>
            <button
              type="button"
              onClick={() =>
                openShare(`https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`)
              }
              className="min-h-9 rounded-full bg-[#25d366] text-sm font-semibold text-white"
            >
              WhatsApp
            </button>
            <button
              type="button"
              onClick={() => void copy()}
              className="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-full bg-muted text-sm font-semibold"
            >
              <Copy className="size-3.5" aria-hidden />
              Copy link
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
