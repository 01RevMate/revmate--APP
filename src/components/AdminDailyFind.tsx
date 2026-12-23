import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { MessageCircleHeart, Sparkles } from "lucide-react";
import { fetchDailyFind, fetchWaitingFirstPosts, setDailyFind } from "@/lib/growth";

/** Admin, on a live advert: make it today's Find of the day. */
export function AdminDailyFindButton({ listingId }: { listingId: string }) {
  const queryClient = useQueryClient();
  const { data: find } = useQuery({ queryKey: ["daily-find"], queryFn: fetchDailyFind });
  const [busy, setBusy] = useState(false);
  const isToday = find?.listing_id === listingId;

  async function run(id: string | null) {
    setBusy(true);
    try {
      await setDailyFind(id);
      await queryClient.invalidateQueries({ queryKey: ["daily-find"] });
      toast.success(id ? "Now the Find of the day" : "Removed");
    } catch (err) {
      toast.error(
        err instanceof Error && /function|schema cache/i.test(err.message)
          ? "Run SQL step 63 first."
          : err instanceof Error
            ? err.message
            : "Couldn't save",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      disabled={busy}
      onClick={() => void run(isToday ? null : listingId)}
      className="mt-3 flex min-h-10 items-center gap-2 rounded-full border border-amber-500/60 bg-amber-400/10 px-3 text-xs font-semibold disabled:opacity-50"
    >
      <Sparkles className="size-4 text-amber-600" />
      {isToday ? "Admin · Find of the day (tap to remove)" : "Admin · Make Find of the day"}
    </button>
  );
}

/** Admin → People: first posts with no comments and first adverts, to say hi to. */
export function AdminSayHi() {
  const { data } = useQuery({
    queryKey: ["admin", "waiting-first"],
    queryFn: fetchWaitingFirstPosts,
    staleTime: 60_000,
  });
  if (!data) return null;
  return (
    <section className="mt-6 rounded-2xl border border-border bg-card p-4">
      <h2 className="flex items-center gap-2 font-semibold">
        <MessageCircleHeart className="size-5 text-primary" /> Say hi to new people
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        First posts with no comments yet, and first adverts (last 3 days). A quick reply in the
        first day makes people come back.
      </p>
      {data.length === 0 ? (
        <p className="mt-3 text-sm">Everyone's had a reply. Nice.</p>
      ) : (
        <ul className="mt-3 divide-y divide-border">
          {data.map((item) => (
            <li key={`${item.kind}-${item.id}`}>
              <Link
                to={item.kind === "post" ? "/posts/$postId" : "/marketplace/$listingId"}
                params={item.kind === "post" ? { postId: item.id } : { listingId: item.id }}
                className="flex min-h-12 items-center gap-3 py-2"
              >
                <span
                  className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold ${item.kind === "post" ? "bg-sky-500/15 text-sky-700 dark:text-sky-300" : "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"}`}
                >
                  {item.kind === "post" ? "Post" : "Advert"}
                </span>
                <span className="min-w-0 flex-1 truncate text-sm">
                  {item.snippet?.trim() || "(photo only)"}
                </span>
                <span className="shrink-0 text-xs text-muted-foreground">
                  {timeAgo(item.created_at)}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function timeAgo(iso: string) {
  const h = Math.floor((Date.now() - new Date(iso).getTime()) / 3_600_000);
  return h < 1 ? "now" : h < 24 ? `${h}h` : `${Math.floor(h / 24)}d`;
}
