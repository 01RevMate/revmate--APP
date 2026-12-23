import { ChevronRight } from "lucide-react";
import { CarLogo } from "@/components/CarLogo";
import { CAR_MAKES } from "@/lib/carLogos";
import { forSalePath, modelFromTitle } from "@/lib/makeModelPages";

/** "More BMW 3 Series for sale" under a car advert: helps buyers and Google. */
export function MoreLikeThisLink({
  listing,
}: {
  listing: { title: string; make?: string | null; model?: string | null };
}) {
  const make =
    CAR_MAKES.find((m) => m.toLowerCase() === listing.make?.trim().toLowerCase()) ??
    CAR_MAKES.find((m) => listing.title.toLowerCase().startsWith(`${m.toLowerCase()} `));
  if (!make) return null;
  const model = listing.model?.trim() || modelFromTitle(listing.title, make);
  const name = model ? `${make} ${model}` : make;
  return (
    <a
      href={forSalePath(make, model)}
      className="mt-4 flex min-h-12 items-center gap-3 rounded-2xl border border-border bg-card px-3 text-sm font-semibold"
    >
      <CarLogo make={make} className="size-7" />
      <span className="flex-1">More {name} for sale</span>
      <ChevronRight className="size-4 text-muted-foreground" />
    </a>
  );
}
