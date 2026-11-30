import { createFileRoute, Link, Outlet, useMatch } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeftRight } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { fetchMyDeals, STATUS_LABEL } from "@/lib/swapDeals";

export const Route = createFileRoute("/deals")({
  head: () => ({ meta: [{ title: "My swaps & deals — RevMate" }, { name: "description", content: "Your car swap proposals, agreements and ratings on RevMate." }, { name: "robots", content: "noindex" }] }),
  component: DealsPage,
});

function DealsPage() {
  const child = useMatch({ from: "/deals/$dealId", shouldThrow: false });
  const { user, loading } = useAuth();
  const { data, isLoading } = useQuery({ queryKey: ["swap-deals", user?.id], queryFn: () => fetchMyDeals(user!.id), enabled: !!user });
  if (child) return <Outlet />;
  if (loading) return null;
  if (!user) return <div className="mx-auto max-w-xl p-6 text-center"><p>Sign in to see your swaps.</p><Link to="/login" className="mt-3 inline-block font-semibold text-primary">Sign in</Link></div>;
  return (
    <div className="mx-auto max-w-2xl px-4 py-6">
      <h1 className="flex items-center gap-2 text-2xl font-bold"><ArrowLeftRight className="size-5" /> My swaps</h1>
      {isLoading ? <p className="mt-6 text-muted-foreground">Loading…</p> : !data?.length ? (
        <p className="mt-6 text-muted-foreground">No swaps yet. Find a car marked “Open to swaps” in Buy & Sell and tap Propose a swap.</p>
      ) : (
        <ul className="mt-4 space-y-2">
          {data.map((d) => {
            const other = d.owner_id === user.id ? d.proposer : d.owner;
            return (
              <li key={d.id}>
                <Link to="/deals/$dealId" params={{ dealId: d.id }} className="flex items-center justify-between gap-3 rounded-2xl bg-card p-4 shadow-sm">
                  <div className="min-w-0">
                    <p className="truncate font-semibold">{d.offered_title} ⇄ {d.listing?.title}</p>
                    <p className="text-sm text-muted-foreground">with @{other?.username}</p>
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
