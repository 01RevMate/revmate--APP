import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { dealIntent, intentPriceLabel, INTENT_INFO } from "@/lib/dealIntent";

type Fresh = {
  id: string;
  title: string;
  price: number | null;
  photos: string[] | null;
  type: string;
  open_to_swaps: boolean | null;
  open_to_offers: boolean | null;
  created_at: string;
};

async function fetchJustListed(): Promise<Fresh[]> {
  const { data, error } = await supabase
    .from("listings")
    .select("id, title, price, photos, type, open_to_swaps, open_to_offers, created_at")
    .eq("status", "active")
    .order("created_at", { ascending: false })
    .limit(12);
  if (error) throw error;
  // Photo adverts only: a row of blank tiles would make the app look emptier, not busier.
  return ((data ?? []) as unknown as Fresh[]).filter((l) => l.photos?.[0]).slice(0, 8);
}

function ago(iso: string) {
  const hrs = (Date.now() - new Date(iso).getTime()) / 3_600_000;
  if (hrs < 1) return "Just now";
  if (hrs < 24) return `${Math.floor(hrs)}h ago`;
  const days = Math.floor(hrs / 24);
  return days < 7 ? `${days}d ago` : "";
}

/** Newest real cars for sale and swap, so the home feed always has something to look at. */
export function JustListed() {
  const { data = [] } = useQuery({
    queryKey: ["just-listed"],
    queryFn: fetchJustListed,
    staleTime: 2 * 60_000,
  });
  if (data.length < 2) return null;
  return (
    <section aria-labelledby="just-listed" className="-mx-3 sm:mx-0">
      <div className="flex items-center justify-between px-4 sm:px-1">
        <h2 id="just-listed" className="text-base font-bold">
          Just listed
        </h2>
        <Link
          to="/marketplace"
          className="flex min-h-9 items-center gap-0.5 text-sm font-semibold text-primary"
        >
          See all <ChevronRight className="size-4" />
        </Link>
      </div>
      <ul className="no-scrollbar mt-1 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 pb-2 pt-1 sm:scroll-px-1 sm:px-1">
        {data.map((l) => {
          const intent = dealIntent(l);
          const when = ago(l.created_at);
          return (
            <li key={l.id} className="w-36 shrink-0 snap-start">
              <Link
                to="/marketplace/$listingId"
                params={{ listingId: l.id }}
                className="block active:scale-[0.98]"
              >
                <span className="relative block aspect-[4/5] overflow-hidden rounded-2xl bg-muted">
                  <img
                    src={l.photos![0]}
                    alt={l.title}
                    loading="lazy"
                    className="size-full object-cover"
                  />
                  <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent p-2.5 pt-8 text-white">
                    <span className="block text-sm font-bold leading-tight">
                      {intentPriceLabel(intent, l.price)}
                    </span>
                    <span className="block text-[11px] opacity-85">
                      {[intent !== "sale" ? INTENT_INFO[intent].label : "", when]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                  </span>
                </span>
                <span className="mt-1.5 block truncate px-0.5 text-sm font-medium">{l.title}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
