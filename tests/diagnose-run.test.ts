// Fix a problem: AI requests always fit what the diagnose function accepts,
// late answers never land on another symptom or account, and turning AI off
// stops it even when the saved choice can't be removed.
import { describe, expect, test } from "bun:test";
import { mkdtempSync, readFileSync, writeFileSync } from "fs";
import { tmpdir } from "os";
import { join } from "path";
import { AI_LIMITS, clip, fitNextQuestion, fitRequest } from "../src/lib/aiDiagnosisLimits";
import {
  forgetOneOffConsent,
  giveConsent,
  hasConsent,
  mayCall,
  withdrawConsent,
} from "../src/lib/featureConsent";

const src = (p: string) => readFileSync(`${import.meta.dir}/../${p}`, "utf8");

// The real server schema, loaded with the installed zod instead of Deno's npm: specifier.
async function serverPrompt() {
  const dir = mkdtempSync(join(tmpdir(), "diag-"));
  const file = join(dir, "prompt.ts");
  const zod = require.resolve("zod");
  writeFileSync(
    file,
    src("supabase/functions/diagnose/prompt.ts").replace(/"npm:zod@[^"]+"/, JSON.stringify(zod)),
  );
  return (await import(file)) as typeof import("../supabase/functions/diagnose/prompt");
}

const long = (n: number) => "word ".repeat(Math.ceil(n / 5)).slice(0, n);

describe("AI requests fit the server's limits", () => {
  test("an over-long follow-up question/answer used to be refused, and now fits", async () => {
    const { RequestSchema } = await serverPrompt();
    const req = {
      car: {
        make: long(80),
        model: long(90),
        year: "20199",
        fuel: long(30),
        mileage: "1234567890123",
      },
      area: long(90),
      answers: Array.from({ length: 14 }, () => ({ question: long(200), answer: long(200) })),
      description: long(1500),
      followups: Array.from({ length: 5 }, () => ({ question: long(290), answer: long(160) })),
      builtInGuess: [long(200), "b", "c", "d"],
      commonIssues: Array.from({ length: 12 }, () => ({
        title: long(200),
        reports: 3.7,
        resolved: 1,
      })),
    };
    // Before: sent as-is → "Bad request".
    expect(RequestSchema.safeParse(req).success).toBe(false);
    // After: clipped before sending → accepted.
    const fitted = fitRequest(req);
    const r = RequestSchema.safeParse(fitted);
    expect(r.success).toBe(true);
    expect(fitted.followups.length).toBe(3);
    expect(fitted.followups[0].question.length).toBeLessThanOrEqual(200);
    expect(fitted.followups[0].answer.length).toBeLessThanOrEqual(120);
  });

  test("a follow-up built from a long AI question/option is accepted when sent back", async () => {
    const { RequestSchema, tidyResult } = await serverPrompt();
    const fromModel = tidyResult(
      {
        next_question: { text: long(400), options: [long(300), long(300), "No"] },
        causes: [],
        summary: "",
        safety_warning: null,
        confident: false,
        community_post: "",
      } as never,
      0,
    );
    // Server clips what it returns…
    expect(fromModel.next_question!.text.length).toBeLessThanOrEqual(200);
    expect(fromModel.next_question!.options.every((o) => o.length <= 120)).toBe(true);
    // …and the app clips again before showing (an older server, or a proxy).
    const shown = fitNextQuestion({ text: long(400), options: [long(300), "No"] })!;
    const req = fitRequest({
      area: "Overheating",
      answers: [],
      followups: [{ question: shown.text, answer: shown.options[0] }],
    });
    expect(RequestSchema.safeParse(req).success).toBe(true);
  });

  test("limits match the server schema exactly", () => {
    const p = src("supabase/functions/diagnose/prompt.ts");
    const n = (re: RegExp) => Number(p.match(re)![1]);
    expect(n(/area: short\((\d+)\)/)).toBe(AI_LIMITS.area);
    expect(n(/answers: z\.array\(z\.object\(\{ question: short\((\d+)\)/)).toBe(
      AI_LIMITS.answerQuestion,
    );
    expect(n(/followups: z\.array\(z\.object\(\{ question: short\((\d+)\)/)).toBe(
      AI_LIMITS.followupQuestion,
    );
    expect(n(/description: short\((\d+)\)/)).toBe(AI_LIMITS.description);
    expect(n(/MAX_ROUNDS = (\d+)/)).toBe(AI_LIMITS.followups);
  });

  test("clip and fitNextQuestion", () => {
    expect(clip("  a   b  ", 10)).toBe("a b");
    expect(clip(long(300), 120).length).toBeLessThanOrEqual(120);
    expect(clip(long(300), 120).endsWith("…")).toBe(true);
    expect(fitNextQuestion({ text: "Q?", options: ["Yes"] })).toBeNull();
    expect(fitNextQuestion({ text: " ", options: ["Yes", "No"] })).toBeNull();
    expect(fitNextQuestion({ text: "Q?", options: ["Yes", "Yes", " ", "No"] })).toEqual({
      text: "Q?",
      options: ["Yes", "No"],
    });
    expect(fitNextQuestion(null)).toBeNull();
  });
});

describe("turning AI off always stops it", () => {
  const U = "00000000-0000-4000-8000-0000000000a1";
  const mem = () => {
    const m = new Map<string, string>();
    return {
      getItem: (k: string) => m.get(k) ?? null,
      setItem: (k: string, v: string) => void m.set(k, v),
      removeItem: (k: string) => void m.delete(k),
    };
  };

  test("a removal that fails still blocks every later request, and reports failure", () => {
    const s = mem();
    giveConsent("ai-diagnose", U, s);
    expect(mayCall("ai-diagnose", U, s)).toBe(true);
    const stuck = { ...s, removeItem: () => {} }; // removal silently does nothing
    expect(withdrawConsent("ai-diagnose", U, stuck)).toBe(false);
    expect(hasConsent("ai-diagnose", U, stuck)).toBe(false);
    expect(mayCall("ai-diagnose", U, stuck)).toBe(false);
    const throws = {
      ...s,
      removeItem: () => {
        throw new Error("denied");
      },
    };
    expect(withdrawConsent("ai-diagnose", U, throws)).toBe(false);
    expect(mayCall("ai-diagnose", U, throws)).toBe(false);
    // Saying yes again turns it back on.
    giveConsent("ai-diagnose", U, s);
    expect(mayCall("ai-diagnose", U, s)).toBe(true);
    withdrawConsent("ai-diagnose", U, s);
  });

  test("a one-off permission is forgotten when the account changes", () => {
    const full = {
      getItem: () => null,
      setItem: () => {
        throw new Error("full");
      },
      removeItem: () => {},
    };
    expect(giveConsent("ai-diagnose", U, full)).toBe(false);
    forgetOneOffConsent();
    expect(mayCall("ai-diagnose", U, full)).toBe(false);
    const useAuth = src("src/hooks/useAuth.tsx");
    expect(useAuth).toContain("forgetOneOffConsent()");
  });
});

describe("late AI answers never show for another symptom or account", () => {
  const d = src("src/routes/diagnose.tsx");
  const run = d.slice(d.indexOf("async function runAi"), d.indexOf("// Another account"));

  test("every request has a run and account check and can be aborted", () => {
    expect(run).toContain(
      "const current = () => run === runRef.current && uidRef.current === uid;",
    );
    expect(run).toContain("ctl.signal");
    // Nothing is set after the await without checking the run first.
    const afterAwait = run.slice(run.indexOf("await askAi"));
    const firstSet = afterAwait.search(/set[A-Z]\w*\(/);
    expect(afterAwait.indexOf("if (!current()) return;")).toBeLessThan(firstSet);
    expect(run).toMatch(/catch \(err\) \{\s*if \(!current\(\)\) return;/);
    expect(run).toMatch(/finally \{\s*if \(current\(\)\)/);
  });

  test("start again, another symptom, changing an answer and back all stop the request", () => {
    const clear = d.slice(d.indexOf("function clearResult()"), d.indexOf("function reset()"));
    expect(clear).toContain("stopAi();");
    const stop = d.slice(d.indexOf("function stopAi()"), d.indexOf("function clearResult()"));
    expect(stop).toContain("runRef.current += 1;");
    expect(stop).toContain("abortRef.current?.abort();");
    expect(d.slice(d.indexOf("function reset()"), d.indexOf("function answer("))).toContain(
      "clearResult();",
    );
    expect(d.slice(d.indexOf("function startArea("), d.indexOf("function readTyped("))).toContain(
      "clearResult();",
    );
    expect(d.slice(d.indexOf("function back()"), d.indexOf("function pickGarageCar("))).toContain(
      "stopAi();",
    );
  });

  test("sign-out, another account, expired login and AI turned off clear it", () => {
    expect(d).toMatch(
      /useEffect\(\(\) => \{[\s\S]*?if \(prev === null \|\| prev === uid\) return;\s*reset\(\);/,
    );
    expect(run).toMatch(/err instanceof AiAuthError\) \{[\s\S]*?reset\(\);/);
    expect(d).toMatch(
      /onConsentChange\(\(\) => \{[\s\S]*?hasConsent\("ai-diagnose", uid\)[\s\S]*?clearResult\(\);/,
    );
    expect(src("src/lib/aiDiagnosis.ts")).toContain("context?.status === 401");
  });
});
