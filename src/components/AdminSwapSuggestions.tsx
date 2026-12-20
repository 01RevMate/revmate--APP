import { useQuery } from "@tanstack/react-query";
import { looseDb } from "@/lib/looseDb";

// Admin → Marketing: Suggested Swaps totals for the last 30 days. Daily
// counts only; nothing says who saw or opened what. Hidden until 0104 runs.

const LABELS: [string, string][] = [
  ["shown", "Lists shown"],
  ["view", "Adverts opened"],
  ["offer_start", "Offers started"],
  ["offer_sent", "Offers sent"],
];

export function AdminSwapSuggestions() {
  const stats = useQuery({
    queryKey: ["admin", "swap-suggestions"],
    queryFn: async () => {
      const { data, error } = await looseDb.rpc("admin_swap_suggestion_stats", { p_days: 30 });
      if (error) throw new Error(error.message);
      return new Map(
        (data as { event: string; total: number }[]).map((r) => [r.event, Number(r.total)]),
      );
    },
    retry: false,
  });
  if (stats.isError || !stats.data) return null;
  return (
    <div>
      <h3 className="font-semibold">Suggested swaps (last 30 days)</h3>
      <div className="mt-2 grid grid-cols-2 gap-2">
        {LABELS.map(([key, label]) => (
          <div key={key} className="rounded-lg bg-muted/60 p-2">
            <p className="text-lg font-bold">{stats.data.get(key) ?? 0}</p>
            <p className="text-xs text-muted-foreground">{label}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
