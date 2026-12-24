import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, RotateCcw, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

/**
 * Deleted members' files (SQL 0116). Counts only: no file names or accounts.
 * "Remove now" runs the media-cleanup server function, which re-checks every
 * file in the database before removing it. Hidden until the SQL has run.
 */
type Status = {
  files: Record<string, number>;
  jobs: Record<string, number>;
  due_now: number;
  recent_errors: { error: string; files: number }[];
};

/** The server stores fixed codes only (never raw storage text). */
const ERROR_LABELS: Record<string, string> = {
  not_removed: "Storage didn't remove it",
  still_present: "Still in storage after removal",
  storage_error: "Storage error",
  unsupported_bucket: "Unsupported storage folder",
  timeout: "Storage timed out",
};

const rpc = supabase.rpc.bind(supabase) as unknown as (
  fn: string,
) => Promise<{ data: unknown; error: { message: string } | null }>;

export function AdminMediaCleanup() {
  const qc = useQueryClient();
  const status = useQuery({
    queryKey: ["admin-media-cleanup"],
    queryFn: async () => {
      const { data, error } = await rpc("admin_media_cleanup_status");
      return error ? null : (data as Status);
    },
    staleTime: 30_000,
  });
  const run = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.functions.invoke<{
        ok?: boolean;
        removed?: number;
        failed?: number;
        error?: string;
      }>("media-cleanup", { body: {} });
      if (error || !data?.ok) throw new Error(data?.error ?? "Cleanup didn't run");
      return data;
    },
    onSuccess: (d) =>
      toast.success(
        d.failed
          ? `Removed ${d.removed ?? 0}. ${d.failed} will be tried again.`
          : `Removed ${d.removed ?? 0}.`,
      ),
    onError: (e) => toast.error(e instanceof Error ? e.message : "Cleanup didn't run"),
    onSettled: () => void qc.invalidateQueries({ queryKey: ["admin-media-cleanup"] }),
  });
  const retry = useMutation({
    mutationFn: async () => {
      const { error } = await rpc("admin_retry_media_cleanup");
      if (error) throw new Error(error.message);
    },
    onSettled: () => void qc.invalidateQueries({ queryKey: ["admin-media-cleanup"] }),
  });

  const s = status.data;
  if (!s) return null;
  const f = s.files;
  const waiting = (f["pending"] ?? 0) + (f["working"] ?? 0);
  const failed = f["failed"] ?? 0;
  const review = s.jobs["needs_review"] ?? 0;
  if (!waiting && !failed && !review && !(f["done"] ?? 0)) return null;

  return (
    <section className="mb-4 rounded-2xl border bg-card p-4">
      <div className="flex flex-wrap items-center gap-2">
        <Trash2 className="size-4 text-muted-foreground" aria-hidden />
        <h2 className="text-sm font-semibold">Deleted accounts&apos; files</h2>
      </div>
      <p className="mt-1 text-sm text-muted-foreground">
        {waiting} waiting · {f["done"] ?? 0} removed · {f["kept_shared"] ?? 0} kept (still used) ·{" "}
        <span className={failed ? "font-medium text-destructive" : ""}>{failed} failed</span>
        {review > 0 &&
          ` · ${review} account${review === 1 ? "" : "s"} need review (over 5,000 files)`}
      </p>
      {s.recent_errors.length > 0 && (
        <ul className="mt-2 space-y-0.5 text-xs text-muted-foreground">
          {s.recent_errors.slice(0, 3).map((e) => (
            <li key={e.error}>
              {e.files} × {ERROR_LABELS[e.error] ?? "Storage error"}
            </li>
          ))}
        </ul>
      )}
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          disabled={run.isPending || s.due_now === 0}
          onClick={() => run.mutate()}
          className="inline-flex min-h-11 items-center gap-2 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground disabled:opacity-50"
        >
          {run.isPending && <Loader2 className="size-4 animate-spin" />}
          Remove now{s.due_now ? ` (${s.due_now})` : ""}
        </button>
        {failed > 0 && (
          <button
            type="button"
            disabled={retry.isPending}
            onClick={() => retry.mutate()}
            className="inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm font-semibold"
          >
            <RotateCcw className="size-4" aria-hidden /> Try failed again
          </button>
        )}
      </div>
    </section>
  );
}
