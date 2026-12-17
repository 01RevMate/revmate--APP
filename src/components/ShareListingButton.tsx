import { useState } from "react";
import { Check, Loader2, Share2 } from "lucide-react";
import { toast } from "sonner";
import { absoluteUrl } from "@/lib/seo";
import { recordShare } from "@/lib/contentStats";
import { useAuth } from "@/hooks/useAuth";

/**
 * Shares a marketplace advert through the phone's native share sheet
 * (WhatsApp, Messages, etc.), falling back to copying the link on
 * devices without one — e.g. most desktop browsers.
 */
export function ShareListingButton({
  listingId,
  title,
  isSwap = false,
  className = "",
}: {
  listingId: string;
  title: string;
  isSwap?: boolean;
  className?: string;
}) {
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const { user } = useAuth();

  async function share() {
    setBusy(true);
    try {
      // ?via=sh lets Admin → Marketing count visits that came from members sharing.
      const url = absoluteUrl(`/marketplace/${listingId}?via=sh`);
      const text = `${title} — ${isSwap ? "open to car swaps" : "for sale"} on RevMate`;
      // Native share sheet first (WhatsApp, Messages, Facebook...).
      if (typeof navigator.share === "function") {
        try {
          await navigator.share({ title, text, url });
          if (user) recordShare("listing", listingId);
          return;
        } catch (err) {
          // Closed the sheet without sharing — not an error.
          if (err instanceof DOMException && err.name === "AbortError") return;
          // Anything else (unsupported share target) falls through to copying.
        }
      }
      // No share sheet — copy the link instead.
      try {
        await navigator.clipboard.writeText(`${text} ${url}`);
        setCopied(true);
        if (user) recordShare("listing", listingId);
        toast.success("Link copied — paste it anywhere");
        setTimeout(() => setCopied(false), 2000);
      } catch {
        toast.error("Couldn't share this advert — copy the link from the address bar");
      }
    } finally {
      // Always free the button, even after a successful share.
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      onClick={() => void share()}
      disabled={busy}
      aria-label={`Share ${title}`}
      className={`flex items-center justify-center gap-2 rounded-md px-4 py-2.5 text-sm font-medium transition-colors disabled:opacity-60 ${className}`}
    >
      {busy ? (
        <Loader2 className="size-4 animate-spin" />
      ) : copied ? (
        <Check className="size-4" />
      ) : (
        <Share2 className="size-4" />
      )}
      Share
    </button>
  );
}
