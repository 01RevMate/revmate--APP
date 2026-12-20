import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { looseDb } from "@/lib/looseDb";
import { END_REASON_LABEL, type EndReasonId } from "@/lib/endReasons";

// Admin → Marketing: why adverts came down, as counts plus the latest
// "Something else" notes. Never shows who ended which advert.

type Row = { reason: EndReasonId; adverts: number; notes: string[] | null };

export function AdminEndReasons() {
  const [days, setDays] = useState(30);
  const stats = useQuery({
    queryKey: ["admin", "end-reasons", days],
    queryFn: async () => {
      const { data, error } = await looseDb.rpc("admin_listing_end_reasons", { p_days: days });
      if (error) throw new Error(error.message);
      return data as Row[];
    },
    retry: false,
  });
  const total = (stats.data ?? []).reduce((sum, r) => sum + Number(r.adverts), 0);
  const notes = (stats.data ?? []).flatMap((r) => r.notes ?? []);

  return (
    <div>
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-semibold">Why adverts ended</h3>
        <select
          value={days}
          onChange={(e) => setDays(Number(e.target.value))}
          className="rounded-md border border-input bg-background px-2 py-1 text-sm"
          aria-label="Period"
        >
          <option value={7}>Last 7 days</option>
          <option value={30}>Last 30 days</option>
          <option value={90}>Last 90 days</option>
        </select>
      </div>
      {stats.error ? (
        <p className="mt-2 text-sm text-muted-foreground">
          Run SQL step 57 (advert end reasons) to see this.
        </p>
      ) : total === 0 ? (
        <p className="mt-2 text-sm text-muted-foreground">
          {stats.isLoading ? "Loading…" : "No adverts ended in this period yet."}
        </p>
      ) : (
        <>
          <ul className="mt-2 space-y-2">
            {stats.data!.map((r) => {
              const count = Number(r.adverts);
              const pct = Math.round((count / total) * 100);
              return (
                <li key={r.reason} className="rounded-xl border border-border p-3">
                  <div className="flex items-center justify-between gap-2 text-sm">
                    <span className="font-semibold">{END_REASON_LABEL[r.reason] ?? r.reason}</span>
                    <span className="tabular-nums text-muted-foreground">
                      {count} · {pct}%
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
                    <div className="h-full rounded-full bg-primary" style={{ width: `${pct}%` }} />
                  </div>
                </li>
              );
            })}
          </ul>
          {notes.length > 0 && (
            <div className="mt-3 rounded-xl bg-muted/60 p-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Latest notes
              </p>
              <ul className="mt-1.5 space-y-1 text-sm">
                {notes.map((n, i) => (
                  <li key={i}>“{n}”</li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}
    </div>
  );
}
