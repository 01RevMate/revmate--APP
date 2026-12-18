import { absoluteUrl } from "@/lib/seo";
import { formatPrice } from "@/lib/marketplace";
import type { ListingLinkSeo } from "@/lib/seoData";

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
