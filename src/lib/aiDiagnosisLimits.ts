// Size limits for AI diagnosis requests, kept apart from aiDiagnosis.ts (which
// loads the Supabase client) so they can be tested on their own.
import type { AiRequest, AiResult } from "@/lib/aiDiagnosis";

// Must match RequestSchema in supabase/functions/diagnose/prompt.ts: anything
// longer was refused there as "Bad request". Everything is clipped to these
// before sending, and AI follow-up questions/choices are clipped the same way
// before they are shown, so what the member taps is exactly what gets sent.
export const AI_LIMITS = {
  area: 60,
  answerQuestion: 120,
  answer: 120,
  answers: 10,
  description: 1000,
  followupQuestion: 200,
  followups: 3, // MAX_AI_ROUNDS
  guess: 120,
  guesses: 3,
  issueTitle: 160,
  issues: 10,
  make: 40,
  model: 60,
  year: 4,
  fuel: 20,
  mileage: 10,
  options: 6,
} as const;

/** Trims and shortens to `max` characters, on a word boundary where possible, with an ellipsis. */
export function clip(text: string, max: number): string {
  const t = text.replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max - 1);
  const space = cut.lastIndexOf(" ");
  return `${(space > max * 0.6 ? cut.slice(0, space) : cut).trimEnd()}…`;
}

/** The request clipped to the server's limits (never more, so it can't be refused for size). */
export function fitRequest(req: AiRequest): AiRequest {
  const L = AI_LIMITS;
  const pair = (q: { question: string; answer: string }, qMax: number) => ({
    question: clip(q.question, qMax),
    answer: clip(q.answer, L.answer),
  });
  return {
    car: req.car
      ? {
          make: clip(req.car.make, L.make),
          model: clip(req.car.model, L.model),
          ...(req.car.year ? { year: req.car.year.trim().slice(0, L.year) } : {}),
          ...(req.car.fuel ? { fuel: clip(req.car.fuel, L.fuel) } : {}),
          ...(req.car.mileage ? { mileage: req.car.mileage.trim().slice(0, L.mileage) } : {}),
        }
      : null,
    ...(req.powertrain ? { powertrain: req.powertrain } : {}),
    area: clip(req.area, L.area),
    answers: req.answers.slice(0, L.answers).map((a) => pair(a, L.answerQuestion)),
    ...(req.description?.trim() ? { description: clip(req.description, L.description) } : {}),
    followups: req.followups.slice(0, L.followups).map((f) => pair(f, L.followupQuestion)),
    ...(req.builtInGuess
      ? { builtInGuess: req.builtInGuess.slice(0, L.guesses).map((g) => clip(g, L.guess)) }
      : {}),
    ...(req.commonIssues
      ? {
          commonIssues: req.commonIssues.slice(0, L.issues).map((c) => ({
            title: clip(c.title, L.issueTitle),
            reports: Math.trunc(c.reports) || 0,
            resolved: Math.trunc(c.resolved) || 0,
          })),
        }
      : {}),
  };
}

/**
 * An AI follow-up question, only if it fits what we can send back unchanged.
 * Too long (question or any choice) → null, and the built-in guide is used
 * instead: shortening could cut "not", "only when", "since" etc. and change
 * the meaning of a safety-relevant choice. Whitespace is tidied, exact
 * duplicates dropped; nothing is cut.
 */
export function fitNextQuestion(next: AiResult["next_question"]): AiResult["next_question"] {
  if (!next) return null;
  const tidy = (t: unknown) =>
    String(t ?? "")
      .replace(/\s+/g, " ")
      .trim();
  const text = tidy(next.text);
  const raw = (next.options ?? []).map(tidy).filter(Boolean);
  if (!text || text.length > AI_LIMITS.followupQuestion) return null;
  if (raw.some((o) => o.length > AI_LIMITS.answer)) return null;
  const options = [...new Set(raw)];
  if (options.length < 2 || options.length > AI_LIMITS.options) return null;
  return { text, options };
}
