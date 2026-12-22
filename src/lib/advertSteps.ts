import { looseDb } from "@/lib/looseDb";
import { getAttribution, isStaffDevice, isTestVisit } from "@/lib/attribution";

// Advert to offer, step by step (0107_advert_steps.sql). Anonymous daily
// counts only: the step, which action (swap, offer, message), the source and
// whether someone is signed in. No advert or person is recorded. Each step is
// counted once per advert per open tab (remembered in memory only).
//
// Guests who tap an action are asked to join with ?then=<action> on the
// advert link, so signing up brings them back with that form open.

export type AdvertAction = "swap" | "offer" | "message";
export type AdvertStep = "view" | "tap" | "asked_to_join" | "back_after_join" | "sent";

const ACTIONS: AdvertAction[] = ["swap", "offer", "message"];

/** The advert link to come back to after joining, with the action to reopen. */
export function advertResumePath(listingId: string, action: AdvertAction): string {
  return `/marketplace/${encodeURIComponent(listingId)}?then=${action}`;
}

/** The action to reopen from ?then=, if it's one we know. */
export function readThen(searchStr: string): AdvertAction | null {
  const v = new URLSearchParams(searchStr).get("then");
  return ACTIONS.includes(v as AdvertAction) ? (v as AdvertAction) : null;
}

const done = new Set<string>();

export function recordAdvertStep(
  listingId: string,
  step: AdvertStep,
  action: AdvertAction | "none" = "none",
) {
  if (typeof window === "undefined" || isStaffDevice() || isTestVisit()) return;
  const key = `${listingId}:${step}:${action}`;
  if (done.has(key)) return;
  done.add(key);
  void looseDb
    .rpc("record_advert_step", {
      p_step: step,
      p_action: action,
      p_source: getAttribution()?.source ?? "direct",
    })
    .then(() => undefined);
}

export type StepRow = {
  source: string;
  member: boolean;
  step: AdvertStep;
  action: AdvertAction | "none";
  n: number;
};

export type AdvertSteps = {
  steps_since: string | null;
  visits_since: string | null;
  rows: StepRow[];
};

export async function fetchAdvertSteps(days: number): Promise<AdvertSteps> {
  const { data, error } = await looseDb.rpc("admin_advert_steps", { p_days: days });
  if (error) throw new Error(error.message);
  const d = data as AdvertSteps;
  return { ...d, rows: (d.rows ?? []).map((r) => ({ ...r, n: Number(r.n) || 0 })) };
}

/** Totals per step (optionally for one source), for the funnel. */
export function stepTotals(rows: StepRow[], source?: string) {
  const t = { view: 0, tap: 0, asked_to_join: 0, back_after_join: 0, sent: 0 };
  for (const r of rows) if (!source || r.source === source) t[r.step] += r.n;
  return t;
}

/** Totals per action for one step, e.g. how many offers vs swaps were sent. */
export function actionTotals(rows: StepRow[], step: AdvertStep) {
  const t = { swap: 0, offer: 0, message: 0 };
  for (const r of rows) if (r.step === step && r.action !== "none") t[r.action] += r.n;
  return t;
}
