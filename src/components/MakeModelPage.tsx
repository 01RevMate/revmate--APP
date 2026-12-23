import { Link } from "@tanstack/react-router";
import { ArrowLeftRight, Plus } from "lucide-react";
import { CarLogo } from "@/components/CarLogo";
import { formatPrice } from "@/lib/marketplace";
import { forSalePath, slugify, type MakeModelAdvert } from "@/lib/makeModelPages";

/** The visible page for /cars-for-sale/<make>[/<model>]. Real adverts only. */
export function MakeModelPage({
  make,
  model,
  adverts,
}: {
  make: string;
  model: string | null;
  adverts: MakeModelAdvert[];
}) {
  const name = model ? `${make} ${model}` : make;
  const models = model
    ? []
    : [...new Set(adverts.map((a) => a.model).filter((m): m is string => !!m))].slice(0, 20);
  return (
    <main className="mx-auto max-w-5xl px-4 py-5 sm:py-7">
      <nav className="text-xs text-muted-foreground" aria-label="Breadcrumb">
        <Link to="/marketplace" className="underline">
          Buy &amp; Sell
        </Link>
        {" › "}
        {model ? (
          <a href={forSalePath(make)} className="underline">
            {make}
          </a>
        ) : (
          make
        )}
        {model ? ` › ${model}` : ""}
      </nav>
      <header className="mt-3 flex items-center gap-3">
        <CarLogo make={make} className="size-12" />
        <div>
          <h1 className="text-2xl font-bold">Used {name} for sale and swap</h1>
          <p className="text-sm text-muted-foreground">
            {adverts.length
              ? `${adverts.length} live advert${adverts.length === 1 ? "" : "s"} from UK owners on RevMate`
              : `No ${name} adverts right now`}
          </p>
        </div>
      </header>
      <p className="mt-3 max-w-2xl text-sm text-muted-foreground">
        Every {name} here is listed by a real owner. Message them free, make an offer or propose a
        swap with your own car. Always see the V5C and check the MOT history before you pay.
      </p>

      {models.length > 1 && (
        <div className="filter-scroll -mx-4 mt-4 flex gap-2 overflow-x-auto px-4 py-1">
          {models.map((m) => (
            <a
              key={m}
              href={forSalePath(make, m)}
              className="flex min-h-9 shrink-0 items-center rounded-full border border-border bg-card px-3 text-sm font-semibold"
            >
              {make} {m}
            </a>
          ))}
        </div>
      )}

      {adverts.length > 0 ? (
        <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {adverts.map((a) => (
            <li key={a.id}>
              <Link
                to="/marketplace/$listingId"
                params={{ listingId: a.id }}
                className="block overflow-hidden rounded-2xl border border-border bg-card"
              >
                <div className="relative aspect-[4/3] bg-muted">
                  {a.photo && (
                    <img
                      src={a.photo}
                      alt={`${a.title} for sale`}
                      loading="lazy"
                      className="size-full object-cover"
                    />
                  )}
                  {a.open_to_swaps && (
                    <span className="absolute left-1.5 top-1.5 flex items-center gap-1 rounded-full bg-violet-600 px-2 py-0.5 text-[11px] font-bold text-white">
                      <ArrowLeftRight className="size-3" /> Swaps
                    </span>
                  )}
                </div>
                <div className="p-2.5">
                  <p className="font-bold">{a.price != null ? formatPrice(a.price) : "Swap"}</p>
                  <h2 className="truncate text-sm">{a.title}</h2>
                  <p className="truncate text-xs text-muted-foreground">
                    {[
                      a.year,
                      a.mileage != null ? `${a.mileage.toLocaleString("en-GB")} miles` : null,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <div className="mt-6 rounded-2xl border border-dashed border-border p-6 text-center text-sm">
          <p>Nobody's selling a {name} on RevMate right now.</p>
          <Link to="/marketplace" className="mt-2 inline-block font-semibold text-primary">
            Browse every car ›
          </Link>
        </div>
      )}

      <Link
        to="/sell-free"
        className="mt-8 flex items-center justify-center gap-2 rounded-2xl bg-primary p-4 font-bold text-primary-foreground"
      >
        <Plus className="size-5" /> Selling a {name}? List it free
      </Link>
      <p className="sr-only">
        Search terms: used {name} for sale UK, {slugify(name).replace(/-/g, " ")} swap, private
        seller {name}.
      </p>
    </main>
  );
}
