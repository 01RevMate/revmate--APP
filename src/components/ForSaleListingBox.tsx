import { Link } from "@tanstack/react-router";
import { dealIntent, INTENT_INFO, intentPriceLabel, wantsLine } from "@/lib/dealIntent";
import type { PostWithAuthor } from "@/lib/posts";
import { swapValueLabel } from "@/lib/swapAdvert";

/**
 * The price/headline/"view full listing" block for a `for_sale` post.
 * Shared between PostCard and RepostedPost so a share/repost of a for-sale
 * post carries the same listing details instead of just the caption + a photo.
 */
export function ForSaleListingBox({
  post,
  edgeClassName,
  viewerId,
  attached = false,
  bottomClassName = "",
}: {
  post: Pick<PostWithAuthor, "listings" | "posted_as_garage_car" | "user_id">;
  /** Negative-margin class(es) to bleed the box edge-to-edge in its container. */
  edgeClassName: string;
  viewerId?: string | null | undefined;
  /** Directly under a photo/video: no gap, just a 1px divider, so they read as one card. */
  attached?: boolean;
  /** Extra classes for the bottom button, e.g. rounded bottom corners to match the media. */
  bottomClassName?: string;
}) {
  if (!post.listings) return null;
  return (
    <>
      <div
        className={`${attached ? "border-t border-border" : "mt-3"} flex items-center justify-between gap-3 bg-muted px-4 py-3 ${edgeClassName}`}
      >
        <div>
          {viewerId && viewerId === post.user_id && (
            <span className="mb-1 inline-block rounded-full bg-primary px-2 py-0.5 text-xs font-semibold text-primary-foreground">
              This is your ad
            </span>
          )}
          {post.posted_as_garage_car && (
            <p className="text-sm font-semibold text-foreground">
              {post.posted_as_garage_car.year ? `${post.posted_as_garage_car.year} ` : ""}
              {post.posted_as_garage_car.make} {post.posted_as_garage_car.model}
            </p>
          )}
          <p className="text-2xl font-bold text-foreground">
            {post.listings.open_to_swaps
              ? intentPriceLabel(dealIntent({ ...post.listings, type: "car" }), post.listings.price)
              : post.listings.price != null
                ? `£${post.listings.price.toLocaleString("en-GB")}`
                : "POA"}
          </p>
          {post.listings.open_to_swaps && (
            <p className="mt-1 text-sm font-medium text-primary">
              {INTENT_INFO[dealIntent({ ...post.listings, type: "car" })].label}
              {wantsLine(post.listings.swap_wanted)
                ? ` · Wants ${wantsLine(post.listings.swap_wanted)}`
                : ""}
            </p>
          )}
        </div>
        {post.listings.headline && (
          <p className="max-w-[55%] text-right text-sm font-medium italic text-foreground/80">
            {post.listings.headline}
          </p>
        )}
      </div>
      <Link
        to="/marketplace/$listingId"
        params={{ listingId: post.listings.id }}
        onClick={(e) => e.stopPropagation()}
        className={`media-card block min-h-11 bg-primary px-4 py-3 text-center text-sm font-semibold text-primary-foreground hover:bg-primary/90 active:bg-primary/85 ${edgeClassName} ${bottomClassName}`}
      >
        {post.listings.open_to_swaps ? "View swap advert →" : "View full listing →"}
      </Link>
    </>
  );
}
