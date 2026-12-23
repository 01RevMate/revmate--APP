import { createFileRoute, notFound } from "@tanstack/react-router";
import { MakeModelPage } from "@/components/MakeModelPage";
import { fetchMakeModelAdverts, forSalePath, makeFromSlug } from "@/lib/makeModelPages";
import { listingItemList } from "@/components/CrawlableListings";
import { seo } from "@/lib/seo";

/** "3-series" → "3 Series"; keeps the casing of the adverts where it can. */
function modelName(slug: string, adverts: { model: string | null }[]) {
  const match = adverts.find(
    (a) => a.model && a.model.toLowerCase().replace(/[^a-z0-9]+/g, "-") === slug,
  );
  if (match?.model) return match.model;
  return slug
    .split("-")
    .map((w) =>
      w.length <= 3 && /\d/.test(w) ? w.toUpperCase() : w.charAt(0).toUpperCase() + w.slice(1),
    )
    .join(" ");
}

export const Route = createFileRoute("/cars-for-sale/$make/$model")({
  loader: async ({ params }) => {
    const make = makeFromSlug(params.make);
    if (!make) throw notFound();
    const adverts = await fetchMakeModelAdverts(make, params.model);
    return { make, model: modelName(params.model.toLowerCase(), adverts), adverts };
  },
  head: ({ loaderData }) => {
    if (!loaderData) return {};
    const { make, model, adverts } = loaderData;
    const name = `${make} ${model}`;
    return seo({
      title: `Used ${name} for sale and swap in the UK — RevMate`,
      description: `${adverts.length} used ${name} for sale or swap from UK owners on RevMate. Photos, mileage, prices and free messaging.`,
      path: forSalePath(make, model),
      image: adverts[0]?.photo ?? "/og-cars-sale.png",
      noindex: adverts.length === 0,
      jsonLd: listingItemList(
        adverts.map((a) => ({ ...a, type: "car" })),
        `Used ${name} for sale on RevMate`,
      ),
    });
  },
  component: ModelPage,
});

function ModelPage() {
  const { make, model, adverts } = Route.useLoaderData();
  return <MakeModelPage make={make} model={model} adverts={adverts} />;
}
