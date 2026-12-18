import { absoluteUrl } from "@/lib/seo";
import { formatPrice } from "@/lib/marketplace";
import type { ListingLinkSeo, ListingSeo } from "@/lib/seoData";

/**
 * Plain links to live adverts, only in the page's HTML for readers that
 * don't run the app (members never see it: browsers skip <noscript>).
 */
export function CrawlableListings({ listings }: { listings: ListingLinkSeo[] | null }) {
  if (!listings?.length) return null;
  return (
    <noscript>
      <ul>
        {listings.map((l) => (
          <li key={l.id}>
            <a href={`/marketplace/${l.id}`}>
              {l.title} ·{" "}
              {l.open_to_swaps && l.price == null ? "Open to swaps" : formatPrice(l.price)}
              {l.mileage != null ? ` · ${l.mileage.toLocaleString("en-GB")} miles` : ""}
            </a>
          </li>
        ))}
      </ul>
    </noscript>
  );
}

/** schema.org ItemList of the same adverts, for the page's head. */
export function listingItemList(listings: ListingLinkSeo[] | null, name: string) {
  if (!listings?.length) return [];
  return [
    {
      "@context": "https://schema.org",
      "@type": "ItemList",
      name,
      numberOfItems: listings.length,
      itemListElement: listings.map((l, i) => ({
        "@type": "ListItem",
        position: i + 1,
        url: absoluteUrl(`/marketplace/${l.id}`),
        name: l.title,
      })),
    },
  ];
}

/**
 * One advert as plain text for readers that don't run the app (Google,
 * ChatGPT and other AI search). Same public facts as the link preview.
 */
export function CrawlableListing({ listing }: { listing: ListingSeo | null }) {
  if (!listing) return null;
  const facts = [
    listing.year ?? listing.car?.year,
    listing.make,
    listing.model,
    listing.mileage != null ? `${listing.mileage.toLocaleString("en-GB")} miles` : null,
    listing.location_area,
  ]
    .filter(Boolean)
    .join(" · ");
  const price =
    listing.price == null
      ? listing.open_to_swaps
        ? "Open to swaps"
        : "Price on request"
      : `${formatPrice(listing.price)}${listing.open_to_swaps ? " or swap" : ""}`;
  return (
    <noscript>
      <article>
        <h1>{listing.title}</h1>
        <p>{facts ? `${price} · ${facts}` : price}</p>
        {listing.open_to_swaps && listing.swap_wanted ? (
          <p>{`Would swap for: ${listing.swap_wanted}`}</p>
        ) : null}
        {listing.headline ? <p>{listing.headline}</p> : null}
        {listing.description ? <p>{listing.description.slice(0, 2000)}</p> : null}
        <p>
          {`${listing.open_to_swaps ? "Car swap" : "For sale"} on RevMate, the UK car app. Message the owner free in the app. `}
          <a href="/marketplace">See more cars for sale</a>
        </p>
      </article>
    </noscript>
  );
}
