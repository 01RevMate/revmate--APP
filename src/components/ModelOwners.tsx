import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Users } from "lucide-react";
import { CLUB_OPENS_AT, fetchModelOwnerCount } from "@/lib/growth";

/** "14 Golf owners on RevMate" under a current garage car. A number only. */
export function ModelOwners({ make, model }: { make: string; model: string }) {
  const { data: count } = useQuery({
    queryKey: ["model-owners", make.toLowerCase(), model.toLowerCase()],
    queryFn: () => fetchModelOwnerCount(make, model),
    staleTime: 30 * 60_000,
  });
  if (count == null || count < 1) return null;
  const club = count >= CLUB_OPENS_AT;
  return (
    <div className="mt-3 flex min-h-11 items-center gap-2 rounded-2xl bg-muted/50 px-3 text-sm">
      <Users className="size-4 shrink-0 text-primary" aria-hidden />
      <span className="min-w-0 flex-1">
        {count === 1 ? (
          <>You're the first {model} owner here</>
        ) : (
          <>
            <span className="font-semibold">{count}</span> {model} owners on RevMate
          </>
        )}
      </span>
      {club ? (
        <Link to="/groups" className="shrink-0 text-sm font-semibold text-primary">
          Owners club ›
        </Link>
      ) : (
        <span className="shrink-0 text-xs text-muted-foreground">Club at {CLUB_OPENS_AT}</span>
      )}
    </div>
  );
}
