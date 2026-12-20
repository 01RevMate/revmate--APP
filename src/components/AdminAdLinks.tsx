import { useState } from "react";
import { Check, Copy, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { AdminShareAdverts } from "@/components/AdminShareAdverts";
import { linkCampaign } from "@/lib/campaignLabel";
import { AD_DESTINATIONS, adLink, type AdDestinationId, type AdPlatform } from "@/lib/promoKit";

// Admin → Promote: pick what the ad is about and where it's going, then copy
// the tracked link. Each kind of link shows under its own name in Marketing.

const PLATFORMS: { id: AdPlatform; label: string }[] = [
  { id: "tiktok", label: "TikTok" },
  { id: "instagram", label: "Instagram" },
];

/** What Admin → Marketing will list this link under. */
function reportedAs(link: string): string {
  const url = new URL(link);
  const go = /^\/go\/([a-z0-9_-]+)$/.exec(url.pathname)?.[1];
  return go ?? linkCampaign(url.pathname, url.searchParams);
}

export function AdminAdLinks() {
  const [destinationId, setDestinationId] = useState<AdDestinationId>("browse-swaps");
  const [platform, setPlatform] = useState<AdPlatform>("tiktok");
  const [copied, setCopied] = useState(false);
  const destination = AD_DESTINATIONS.find((d) => d.id === destinationId)!;
  const link = adLink(destination, platform);
  const groups = [...new Set(AD_DESTINATIONS.map((d) => d.group))];

  async function copy() {
    if (!link) return;
    try {
      await navigator.clipboard.writeText(link);
      toast.success("Link copied");
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Couldn't copy. Press and hold the link instead.");
    }
  }

  return (
    <div className="rounded-2xl border border-border bg-card p-4">
      <h3 className="font-semibold">Ad link</h3>
      <p className="mt-1 text-sm text-muted-foreground">
        Pick what the ad is about and where you're posting it, then copy the link.
      </p>

      <p className="mt-4 text-sm font-semibold">1. What's the ad about?</p>
      {groups.map((group) => (
        <div key={group} className="mt-2">
          <p className="px-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            {group}
          </p>
          <div className="mt-1.5 grid grid-cols-2 gap-2">
            {AD_DESTINATIONS.filter((d) => d.group === group).map((d) => (
              <button
                key={d.id}
                type="button"
                aria-pressed={destinationId === d.id}
                onClick={() => setDestinationId(d.id)}
                className={`flex min-h-16 flex-col items-start justify-center rounded-xl border px-3 py-2 text-left ${destinationId === d.id ? "border-primary bg-primary/10" : "border-border"}`}
              >
                <span className="text-sm font-semibold leading-tight">{d.label}</span>
                <span className="mt-0.5 text-xs leading-snug text-muted-foreground">{d.hint}</span>
              </button>
            ))}
          </div>
        </div>
      ))}

      <p className="mt-4 text-sm font-semibold">2. Where are you posting it?</p>
      <div
        role="radiogroup"
        aria-label="Where are you posting it?"
        className="mt-2 grid grid-cols-2 gap-1 rounded-xl bg-muted p-1"
      >
        {PLATFORMS.map((p) => (
          <button
            key={p.id}
            type="button"
            role="radio"
            aria-checked={platform === p.id}
            onClick={() => setPlatform(p.id)}
            className={`min-h-10 rounded-lg text-sm font-bold ${platform === p.id ? "bg-background shadow-sm" : "text-muted-foreground"}`}
          >
            {p.label}
          </button>
        ))}
      </div>

      {link ? (
        <div className="mt-4 rounded-xl bg-muted/60 p-3">
          <p className="break-all font-mono text-sm" data-testid="ad-link">
            {link}
          </p>
          <p className="mt-1.5 text-xs text-muted-foreground">
            {link.includes("/go/") ? (
              <>
                Your existing bio page. Shows in Marketing as <strong>{reportedAs(link)}</strong>{" "}
                (opened in the TikTok app shows as from <strong>tiktok</strong>).
              </>
            ) : (
              <>
                Shows in Marketing as <strong>{reportedAs(link)}</strong> from{" "}
                <strong>{platform}</strong>.
              </>
            )}
          </p>
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={() => void copy()}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground"
            >
              {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
              {copied ? "Copied" : "Copy link"}
            </button>
            <a
              href={link}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-background px-4 text-sm font-semibold"
            >
              <ExternalLink className="size-4" /> Open
            </a>
          </div>
        </div>
      ) : (
        <div className="mt-4">
          <p className="text-sm text-muted-foreground">
            Pick the car. Each link opens that advert and shows in Marketing as{" "}
            <strong>advert</strong> from <strong>{platform}</strong>.
          </p>
          <div className="mt-2">
            <AdminShareAdverts channel={platform} allLive />
          </div>
        </div>
      )}

      {platform === "instagram" && (
        <p className="mt-3 text-xs text-muted-foreground">
          Instagram only makes links tappable in your bio, a Story link sticker, DMs and paid ads,
          not in post captions or comments.
        </p>
      )}
    </div>
  );
}
