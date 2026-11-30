import { createFileRoute, Link, Outlet, useMatch } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeftRight } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { fetchMyDeals, STATUS_LABEL } from "@/lib/swapDeals";

export const Route = createFileRoute("/deals")({
  head: () => ({ meta: [{ title: "My swaps & deals — RevMate" }, { name: "description", content: "Your car swap proposals, agreements and ratings on RevMate." }, { property: "og:title", content: "My swaps & deals — RevMate" }, { property: "og:description", content: "Your private car swap proposals, agreements and ratings on RevMate." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" }] }),
  component: DealsPage,
});

function DealsPage() {
  const child = useMatch({ from: "/deals/$dealId", shouldThrow: false });
  const { user, loading } = useAuth();
  const { data, isLoading, isError, refetch } = useQuery({ queryKey: ["swap-deals", user?.id], queryFn: () => user ? fetchMyDeals(user.id) : Promise.resolve([]), enabled: !!user });
  if (child) return <Outlet />;
  if (loading) return null;
  if (!user) return <div className="mx-auto max-w-xl p-6 text-center"><p>Sign in to see your swaps.</p><Link to="/login" className="mt-3 inline-block font-semibold text-primary">Sign in</Link></div>;
  return (
    <div className="mx-auto max-w-2xl px-4 py-6">
      <h1 className="flex items-center gap-2 text-2xl font-bold"><ArrowLeftRight className="size-5" /> My swaps</h1>
      <Link to="/swaps" className="mt-3 inline-block text-sm font-semibold text-primary">Browse the swap feed →</Link>
      {isLoading ? <p className="mt-6 text-muted-foreground">Loading…</p> : isError ? <p className="mt-6 text-muted-foreground">Couldn’t load your invitations. <a href="/deals" onClick={(e) => { e.preventDefault(); void refetch(); }} className="underline">Try again</a></p> : !data?.length ? (
        <p className="mt-6 rounded-md bg-muted p-4 text-muted-foreground">No invitations yet. Browse the swap feed to offer your car.</p>
      ) : (
        <ul className="mt-4 space-y-2">
          {data.map((d) => {
            const other = d.owner_id === user.id ? d.proposer : d.owner;
            return (
              <li key={d.id}>
                <Link to="/deals/$dealId" params={{ dealId: d.id }} className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-card p-4 shadow-sm">
                  <div className="min-w-0">
                    <p className="break-words font-semibold">{d.offered_title} ⇄ {d.listing?.title}</p>
                    <p className="break-words text-sm text-muted-foreground">{d.owner_id === user.id && d.status === "pending" ? `${other?.username} would like to swap with you` : `with ${other?.username}`}</p>
                  </div>
                  <span className="shrink-0 rounded-full bg-muted px-2.5 py-1 text-xs font-medium">{STATUS_LABEL[d.status] ?? d.status}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
