import { createFileRoute, notFound } from "@tanstack/react-router";
import { MakeModelPage } from "@/components/MakeModelPage";
import { fetchMakeModelAdverts, forSalePath, makeFromSlug } from "@/lib/makeModelPages";
import { listingItemList } from "@/components/CrawlableListings";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/cars-for-sale/$make/")({
  loader: async ({ params }) => {
    const make = makeFromSlug(params.make);
    if (!make) throw notFound();
    return { make, adverts: await fetchMakeModelAdverts(make) };
  },
  head: ({ loaderData }) => {
    if (!loaderData) return {};
    const { make, adverts } = loaderData;
    return seo({
      title: `Used ${make} for sale and swap in the UK — RevMate`,
      description: `${adverts.length} used ${make} cars for sale or swap from UK owners on RevMate. See photos, mileage and prices, and message sellers free.`,
      path: forSalePath(make),
      image: adverts[0]?.photo ?? "/og-cars-sale.png",
      noindex: adverts.length === 0,
      jsonLd: listingItemList(
        adverts.map((a) => ({ ...a, type: "car" })),
        `Used ${make} for sale on RevMate`,
      ),
    });
  },
  component: MakePage,
});

function MakePage() {
  const { make, adverts } = Route.useLoaderData();
  return <MakeModelPage make={make} model={null} adverts={adverts} />;
}
