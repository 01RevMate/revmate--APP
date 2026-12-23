import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { fetchMarketListings, fetchSwapListings, formatPrice } from "@/lib/marketplace";

const isTestAdvert = (title: string) => /\bQA\b|TEST ONLY|DO NOT APPROVE/i.test(title);

/**
 * Real cars on RevMate right now, as a swipeable strip, so a visitor from
 * TikTok or Instagram sees cars before anything asks them to join. Adverts
 * are public, so nothing here needs an account. Hidden when there are none.
 */
export function LiveCarStrip({ swaps = false, title }: { swaps?: boolean; title?: string }) {
  const { data } = useQuery({
    queryKey: ["listings", swaps ? "swaps" : "market"],
    queryFn: swaps ? fetchSwapListings : fetchMarketListings,
    staleTime: 5 * 60_000,
  });
  const cars = (data ?? [])
    .filter((l) => l.type === "car" && l.photos?.[0] && !isTestAdvert(l.title))
    .slice(0, 10);
  if (cars.length < 2) return null;
  return (
    <section className="mt-6">
      <div className="flex items-baseline justify-between px-1">
        <h2 className="text-sm font-semibold">
          {title ?? (swaps ? "Up for swap now" : "For sale now")}
        </h2>
        <Link
          to="/marketplace"
          search={swaps ? { type: "car", swaps: true } : { type: "car" }}
          className="text-sm font-semibold text-primary"
        >
          See all
        </Link>
      </div>
      <ul className="filter-scroll -mx-5 mt-2 flex snap-x gap-2 overflow-x-auto px-5 pb-2">
        {cars.map((l) => (
          <li key={l.id} className="w-36 shrink-0 snap-start">
            <Link to="/marketplace/$listingId" params={{ listingId: l.id }} className="block">
              <img
                src={l.photos![0]}
                alt={l.title}
                loading="lazy"
                className="aspect-[4/3] w-full rounded-xl bg-muted object-cover"
              />
              <p className="mt-1 text-sm font-bold">
                {l.price != null ? formatPrice(l.price) : "Swap"}
              </p>
              <p className="truncate text-xs text-muted-foreground">{l.title}</p>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
