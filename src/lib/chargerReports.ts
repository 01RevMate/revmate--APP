import { useQuery } from "@tanstack/react-query";
import { looseDb } from "@/lib/looseDb";

// Charger check-ins (migration 0092): drivers say how a public charger went, so the next driver
// knows before they get there. Reports are anonymous to everyone else: only counts and the latest
// outcome come back, with times rounded to 5 minutes.

export type ChargerOutcome =
  "worked" | "slow" | "payment" | "wont_start" | "broken" | "blocked" | "queue";

export const OUTCOMES: {
  id: ChargerOutcome;
  label: string;
  short: string;
  emoji: string;
  problem: boolean;
}[] = [
  { id: "worked", label: "Charged fine", short: "Worked", emoji: "✅", problem: false },
  { id: "slow", label: "Charged slowly", short: "Slow", emoji: "🐢", problem: true },
  {
    id: "payment",
    label: "Card reader or payment problem",
    short: "Payment problem",
    emoji: "💳",
    problem: true,
  },
  {
    id: "wont_start",
    label: "Wouldn't start charging",
    short: "Won't start",
    emoji: "🔌",
    problem: true,
  },
  { id: "broken", label: "Out of order", short: "Out of order", emoji: "⛔", problem: true },
  {
    id: "blocked",
    label: "Bay blocked by another car",
    short: "Blocked",
    emoji: "🚗",
    problem: true,
  },
  { id: "queue", label: "Queue to charge", short: "Queue", emoji: "⏳", problem: true },
];

export const outcomeOf = (id: string | null | undefined) =>
  OUTCOMES.find((o) => o.id === id) ?? null;

export type ChargerStatus = {
  charger_id: string;
  latest_outcome: ChargerOutcome;
  latest_at: string;
  last_worked_at: string | null;
  reports_7d: number;
  problems_24h: number;
  worked_24h: number;
  top_problem: ChargerOutcome | null;
};

/** True once 0092 is installed. */
export function useChargerReportsFeature(): boolean {
  const { data } = useQuery({
    queryKey: ["feature", "charger-reports"],
    queryFn: async () => {
      try {
        const { data, error } = await looseDb.rpc("charger_reports_ready");
        return !error && data === true;
      } catch {
        return false;
      }
    },
    staleTime: 5 * 60_000,
    retry: false,
  });
  return data === true;
}

/** Latest driver reports for the chargers on screen, keyed by charger id. */
export function useChargerStatuses(ids: string[], enabled: boolean) {
  const key = [...ids].sort().join(",");
  return useQuery({
    queryKey: ["charger-status", key],
    queryFn: async () => {
      const { data, error } = await looseDb.rpc("charger_status", { p_ids: ids.slice(0, 300) });
      if (error) throw new Error(error.message);
      return new Map(((data as ChargerStatus[] | null) ?? []).map((s) => [s.charger_id, s]));
    },
    enabled: enabled && ids.length > 0,
    staleTime: 60_000,
    retry: false,
  });
}

export async function reportCharger(
  chargerId: string,
  outcome: ChargerOutcome,
  connector?: string | null,
) {
  const { error } = await looseDb.from("charger_reports").insert({
    charger_id: chargerId,
    outcome,
    ...(connector ? { connector } : {}),
  });
  if (error) throw new Error(error.message);
}

/** Undo: removes the member's own recent reports for this charger (RLS only allows their own). */
export async function undoChargerReport(chargerId: string, userId: string) {
  const { error } = await looseDb
    .from("charger_reports")
    .delete()
    .eq("charger_id", chargerId)
    .eq("user_id", userId)
    .gt("created_at", new Date(Date.now() - 60 * 60_000).toISOString());
  if (error) throw new Error(error.message);
}

export function ago(iso: string, now = Date.now()): string {
  const mins = Math.max(0, Math.round((now - new Date(iso).getTime()) / 60_000));
  if (mins < 10) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} hr${hours === 1 ? "" : "s"} ago`;
  const days = Math.round(hours / 24);
  return `${days} day${days === 1 ? "" : "s"} ago`;
}

/** One line for a charger, from what drivers said. Problem lines are only shown for 48 hours. */
export function statusLine(
  s: ChargerStatus | undefined,
): { text: string; tone: "good" | "bad" | "info" } | null {
  if (!s) return null;
  const latest = outcomeOf(s.latest_outcome);
  if (!latest) return null;
  const hours = (Date.now() - new Date(s.latest_at).getTime()) / 3_600_000;
  if (!latest.problem) return { text: `Worked ${ago(s.latest_at)} (RevMate driver)`, tone: "good" };
  if (hours <= 48)
    return { text: `${latest.short} ${ago(s.latest_at)} (RevMate driver)`, tone: "bad" };
  if (s.last_worked_at) return { text: `Last worked ${ago(s.last_worked_at)}`, tone: "info" };
  return null;
}
