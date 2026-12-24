import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { formatDistanceToNow } from "date-fns";
import { toast } from "sonner";
import {
  REASON_LABELS,
  fetchContentReports,
  HIDDEN_LABELS,
  reviewContentReport,
  type ContentReport,
} from "@/lib/moderation";

const KIND: Record<ContentReport["target_type"], string> = {
  profile: "Profile",
  comment: "Comment",
  story: "Pit Stop",
};
const VIEWS = [
  ["open", "Open"],
  ["actioned", "Actioned"],
  ["dismissed", "Dismissed"],
] as const;

/**
 * Reports on profiles, comments and Pit Stops (SQL 0117). Shows the reporter's
 * reason and words plus a look at the item while it is still public (never
 * once it has ended, gone private, moved to a group or been removed); no
 * private messages.
 * Hidden until the SQL has run.
 */
export function AdminContentReports() {
  const qc = useQueryClient();
  const [view, setView] = useState<(typeof VIEWS)[number][0]>("open");
  const { data } = useQuery({
    queryKey: ["admin-content-reports", view],
    queryFn: () => fetchContentReports(view),
  });
  if (data === null || data === undefined) return null;

  async function review(id: string, status: ContentReport["status"]) {
    try {
      await reviewContentReport(id, status);
      void qc.invalidateQueries({ queryKey: ["admin-content-reports"] });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't update the report");
    }
  }

  return (
    <section className="mt-8">
      <h2 className="text-lg font-semibold">Profiles, comments &amp; Pit Stops</h2>
      <div className="mt-2 flex flex-wrap gap-2" role="tablist">
        {VIEWS.map(([v, label]) => (
          <button
            key={v}
            type="button"
            role="tab"
            aria-selected={view === v}
            onClick={() => setView(v)}
            className={`min-h-11 rounded-full border px-4 text-sm font-medium ${view === v ? "border-primary bg-primary text-primary-foreground" : "border-input"}`}
          >
            {label}
          </button>
        ))}
      </div>
      {data.length === 0 ? (
        <p className="mt-4 rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
          No reports in this view.
        </p>
      ) : (
        <ul className="mt-4 space-y-3">
          {data.map((r) => (
            <li key={r.id} className="rounded-2xl border bg-card p-4 text-sm">
              <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-semibold">
                  {KIND[r.target_type]}
                </span>
                <span className="font-semibold">{REASON_LABELS[r.reason] ?? r.reason}</span>
                <span className="text-xs text-muted-foreground">
                  {formatDistanceToNow(new Date(r.created_at), { addSuffix: true })} by @
                  {r.reporter_username ?? "deleted"}
                </span>
              </p>
              <p className="mt-1">
                About{" "}
                {r.reported_username ? (
                  <Link
                    to="/u/$username"
                    params={{ username: r.reported_username }}
                    className="font-medium text-primary"
                  >
                    @{r.reported_username}
                  </Link>
                ) : (
                  "a deleted account"
                )}
                {r.reported_status && r.reported_status !== "active" && ` (${r.reported_status})`}
                {r.open_on_person > 1 && (
                  <span className="text-destructive"> · {r.open_on_person} open reports</span>
                )}
              </p>
              {r.details && <p className="mt-1 text-muted-foreground">“{r.details}”</p>}
              <div className="mt-2 rounded-xl bg-muted/50 p-3 text-sm dark:bg-white/[0.06]">
                {r.item === null ? (
                  <span className="text-muted-foreground">It has since been deleted.</span>
                ) : r.item.hidden ? (
                  <span className="text-muted-foreground">
                    {HIDDEN_LABELS[r.item.hidden] ?? "It's no longer public, so it isn't shown."}{" "}
                    You can still dismiss or act on the report.
                  </span>
                ) : (
                  <>
                    {r.item.text ? <p className="break-words">{r.item.text}</p> : null}
                    {r.target_type === "profile" && r.item.username && (
                      <Link
                        to="/u/$username"
                        params={{ username: r.item.username }}
                        className="text-xs font-medium text-primary"
                      >
                        Open @{r.item.username}&apos;s profile
                      </Link>
                    )}
                    {r.target_type === "story" &&
                      r.item.media_url &&
                      r.item.media_type !== "video" && (
                        <img
                          src={r.item.media_url}
                          alt="Reported Pit Stop"
                          className="mt-2 max-h-48 rounded-lg object-contain"
                        />
                      )}
                    {r.target_type === "comment" && r.item.post_id && (
                      <Link
                        to="/posts/$postId"
                        params={{ postId: r.item.post_id }}
                        className="mt-1 inline-block text-xs font-medium text-primary"
                      >
                        Open the post
                      </Link>
                    )}
                  </>
                )}
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {r.status !== "actioned" && (
                  <button
                    type="button"
                    onClick={() => void review(r.id, "actioned")}
                    className="min-h-11 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground"
                  >
                    Mark handled
                  </button>
                )}
                {r.status !== "dismissed" && (
                  <button
                    type="button"
                    onClick={() => void review(r.id, "dismissed")}
                    className="min-h-11 rounded-full border px-4 text-sm font-semibold"
                  >
                    Dismiss
                  </button>
                )}
                {r.status !== "open" && (
                  <button
                    type="button"
                    onClick={() => void review(r.id, "open")}
                    className="min-h-11 rounded-full px-4 text-sm font-semibold text-primary"
                  >
                    Reopen
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
