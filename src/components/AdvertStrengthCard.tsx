import { Link } from "@tanstack/react-router";
import { StrengthGauge } from "@/components/SellExtras";
import { advertStrength } from "@/lib/marketDeals";
import type { MarketListing } from "@/lib/marketplace";

/** For the seller: how strong the advert is and what would push it higher. */
export function AdvertStrengthCard({ listing }: { listing: MarketListing }) {
  const { score, checks } = advertStrength(listing);
  return (
    <div className="mt-4">
      <StrengthGauge score={score} checks={checks} title="Advert strength">
        {score < 90 && (
          <Link
            to="/marketplace/$listingId/edit"
            params={{ listingId: listing.id }}
            className="mt-1.5 inline-block text-xs font-semibold text-primary"
          >
            Rev it up: edit advert →
          </Link>
        )}
      </StrengthGauge>
      <p className="mt-1 px-1 text-[11px] text-muted-foreground">
        Only you see this. Stronger adverts show higher in Buy & Sell.
      </p>
    </div>
  );
}
