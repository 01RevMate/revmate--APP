import { useQuery } from "@tanstack/react-query";
import { Avatar } from "@/components/Avatar";
import { fetchTopInviters } from "@/lib/invites";
import { displayUsername } from "@/lib/usernames";

/** Admin → Promote: members whose invite links brought in the most people (30 days). */
export function AdminTopInviters() {
  const { data } = useQuery({
    queryKey: ["admin", "top-inviters"],
    queryFn: () => fetchTopInviters(30),
    retry: false,
  });
  if (data == null) return null;
  return (
    <div>
      <h3 className="font-semibold">Top inviters</h3>
      <p className="mt-1 text-sm text-muted-foreground">
        Friends who joined from members' invite links in the last 30 days.
      </p>
      {data.length === 0 ? (
        <p className="mt-3 rounded-2xl bg-muted/60 p-3 text-sm text-muted-foreground">
          No invites yet. Members find their link under Menu → Invite friends.
        </p>
      ) : (
        <ol className="mt-3 divide-y divide-border rounded-2xl border border-border">
          {data.map((m, i) => (
            <li key={m.username} className="flex items-center gap-3 px-3 py-2.5">
              <span className="w-5 text-sm font-semibold text-muted-foreground">{i + 1}</span>
              <Avatar photoUrl={m.avatar_url} fallback={m.username} className="size-8" />
              <a
                href={`/u/${m.username.replace(/^@/, "")}`}
                className="min-w-0 flex-1 truncate font-medium"
              >
                {displayUsername(m.username)}
              </a>
              <span className="text-sm font-semibold tabular-nums">{m.joined}</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
