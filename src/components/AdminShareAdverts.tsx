import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Check, Copy, ImageDown, Share2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { INTENT_INFO, dealIntent } from "@/lib/dealIntent";
import { promoUrl, type PromoChannel } from "@/lib/promoKit";
import { roundUpCaption, shareCaption, type ShareableListing } from "@/lib/listingShare";

type Advert = ShareableListing & { photos: string[] | null; status: string };

/** Never share test adverts, whatever their status. */
const isTestAdvert = (title: string) => /\bQA\b|TEST ONLY|DO NOT APPROVE/i.test(title);

async function fetchNewAdverts(allLive: boolean): Promise<Advert[]> {
  const since = new Date(Date.now() - 7 * 24 * 3600_000).toISOString();
  let query = supabase
    .from("listings")
    .select(
      "id, title, type, year, make, model, mileage, price, open_to_swaps, open_to_offers, swap_wanted, location_area, created_at, photos, status",
    )
    .eq("status", "active");
  // "Promote one car" can pick any live car advert, not just this week's.
  query = allLive ? query.eq("type", "car") : query.gte("created_at", since);
  const { data, error } = await query
    .order("created_at", { ascending: false })
    .limit(allLive ? 60 : 30);
  if (error) throw error;
  return ((data ?? []) as Advert[]).filter((a) => !isTestAdvert(a.title));
}

async function copyText(text: string, done = "Copied. Paste it into Facebook.") {
  try {
    await navigator.clipboard.writeText(text);
    toast.success(done);
    return true;
  } catch {
    toast.error("Couldn't copy. Press and hold the text instead.");
    return false;
  }
}

/**
 * Admin → Promote: this week's new adverts with ready captions, so they can be
 * shared to car groups. Only uses what the advert already shows publicly.
 */
export function AdminShareAdverts({
  channel,
  allLive = false,
}: {
  channel: PromoChannel;
  /** Every live car advert with a Copy link button (for an ad about one car). */
  allLive?: boolean;
}) {
  const [copied, setCopied] = useState("");
  const { data, isLoading, isError } = useQuery({
    queryKey: ["admin-share-adverts", allLive],
    queryFn: () => fetchNewAdverts(allLive),
    staleTime: 60_000,
  });

  async function copyAndMark(id: string, text: string, done?: string) {
    if (await copyText(text, done)) {
      setCopied(id);
      window.setTimeout(() => setCopied((c) => (c === id ? "" : c)), 2000);
    }
  }

  async function share(text: string) {
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ text });
      } catch {
        /* Cancelled. */
      }
    } else await copyText(text);
  }

  const adverts = data ?? [];
  const roundUp = roundUpCaption(adverts, promoUrl("/marketplace", channel));

  return (
    <div>
      {!allLive && (
        <>
          <h3 className="font-semibold">New adverts to share</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Live adverts from the last 7 days. Copy a caption, then paste it with the photo. The
            link shows the car's photo and details on Facebook and WhatsApp.
          </p>
        </>
      )}
      {isLoading ? (
        <p className="mt-3 text-sm text-muted-foreground">Loading adverts…</p>
      ) : isError ? (
        <p className="mt-3 text-sm text-destructive">Couldn't load adverts. Try again later.</p>
      ) : adverts.length === 0 ? (
        <p className="mt-3 rounded-2xl bg-muted/60 p-3 text-sm text-muted-foreground">
          {allLive ? "No live car adverts right now." : "No new adverts this week yet."}
        </p>
      ) : (
        <>
          {adverts.length > 1 && !allLive && (
            <button
              type="button"
              onClick={() => void copyAndMark("roundup", roundUp)}
              className="mt-3 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground"
            >
              {copied === "roundup" ? <Check className="size-4" /> : <Copy className="size-4" />}
              {copied === "roundup" ? "Copied" : `Copy all ${adverts.length} as one round-up post`}
            </button>
          )}
          <ul className="mt-3 space-y-2">
            {adverts.map((ad) => {
              const link = promoUrl(`/marketplace/${ad.id}`, channel);
              const caption = shareCaption(ad, link);
              const photo = ad.photos?.find((p) => /^https?:\/\//.test(p));
              const intent = INTENT_INFO[dealIntent(ad)];
              return (
                <li key={ad.id} className="rounded-2xl border border-border bg-card p-3">
                  <div className="flex gap-3">
                    {photo && (
                      <img
                        src={photo}
                        alt=""
                        loading="lazy"
                        className="size-20 shrink-0 rounded-xl object-cover"
                      />
                    )}
                    <div className="min-w-0 flex-1">
                      {ad.type === "car" && (
                        <span
                          className={`inline-block rounded-md px-1.5 py-0.5 text-[11px] font-bold uppercase ${intent.badge}`}
                        >
                          {intent.label}
                        </span>
                      )}
                      <p className="mt-1 whitespace-pre-line break-words text-sm text-muted-foreground">
                        <span className="font-semibold text-foreground">
                          {caption.split("\n")[0]}
                        </span>
                        {"\n"}
                        {caption.split("\n").slice(1).join("\n")}
                      </p>
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {allLive && (
                      <button
                        type="button"
                        onClick={() => void copyAndMark(`link-${ad.id}`, link, "Link copied")}
                        className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground"
                      >
                        {copied === `link-${ad.id}` ? (
                          <Check className="size-4" />
                        ) : (
                          <Copy className="size-4" />
                        )}
                        {copied === `link-${ad.id}` ? "Copied" : "Copy link"}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => void copyAndMark(ad.id, caption)}
                      className={`inline-flex min-h-10 items-center gap-1.5 rounded-full px-4 text-sm font-semibold ${allLive ? "bg-muted" : "bg-primary text-primary-foreground"}`}
                    >
                      {copied === ad.id ? (
                        <Check className="size-4" />
                      ) : (
                        <Copy className="size-4" />
                      )}
                      {copied === ad.id ? "Copied" : "Copy caption"}
                    </button>
                    <button
                      type="button"
                      onClick={() => void share(caption)}
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-muted px-4 text-sm font-semibold"
                    >
                      <Share2 className="size-4" /> Share
                    </button>
                    {photo && (
                      <a
                        href={photo}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-muted px-4 text-sm font-semibold"
                      >
                        <ImageDown className="size-4" /> Photo
                      </a>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
          <p className="mt-2 text-xs text-muted-foreground">
            Tip: on the photo, press and hold to save it, then add it to your post. Adverts are
            public, but it's friendly to let the owner know you've shared it.
          </p>
        </>
      )}
    </div>
  );
}
