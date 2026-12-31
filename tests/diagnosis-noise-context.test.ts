import { describe, expect, test } from "bun:test";
import { diagnose, findArea, type Powertrain } from "../src/lib/diagnosis";
import { readDescription } from "../src/lib/describeIt";
const pick = (questionId: string, optionId: string) => ({ questionId, optionId });
const run = (
  sound: string,
  when: string,
  where = "engine_bay",
  severity = "none",
  fuel: Powertrain = "diesel",
) =>
  diagnose(findArea("noise", fuel)!, [
    pick("sound", sound),
    pick("when", when),
    pick("where", where),
    pick("severity", severity),
  ]);
describe("context-first noise diagnostics", () => {
  test("cold-start knocking is not a belt or an asserted timing-chain diagnosis", () => {
    const r = run("knock", "cold_start");
    expect(r.causes[0]?.id).toBe("engine_knock");
    expect(r.causes.map((x) => x.id)).not.toContain("aux_belt");
    expect(r.causes.map((x) => x.id)).not.toContain("timing_chain");
    expect(r.urgency).toBe("stop");
  });
  test("startup, stationary idle and parked revving distinguish an engine knock", () => {
    for (const when of ["startup", "idle", "revving"]) {
      const r = run("knock", when);
      expect(r.causes[0]?.id).toBe("engine_knock");
      expect(r.causes.some((x) => ["cv_joint", "suspension", "aux_belt"].includes(x.id))).toBe(
        false,
      );
    }
  });
  test("single startup clunk and cold-start squeal are different possibilities", () => {
    expect(run("clunk", "startup").causes[0]?.id).toBe("start_clunk");
    expect(run("squeal", "cold_start").causes[0]?.id).toBe("aux_belt");
    expect(run("rattle", "cold_start").causes[0]?.id).toBe("timing_chain");
  });
  test("walking-speed corner clicks and bumps retain driveline/suspension guidance", () => {
    expect(run("clunk", "turning", "wheel").causes[0]?.id).toBe("cv_joint");
    expect(run("knock", "bumps", "wheel").causes[0]?.id).toBe("suspension");
    expect(run("whistle", "accelerating").causes[0]?.id).toBe("turbo_noise");
  });
  test("warning signs override a non-urgent suggestion and cannot be concealed by missing clues", () => {
    expect(run("squeal", "cold_start", "engine_bay", "oil_warning").urgency).toBe("stop");
    const r = run("not_sure", "not_sure", "not_sure", "heavy_knock");
    expect(r.needClue).toBe(true);
    expect(r.urgency).toBe("stop");
    expect(r.dangers.length).toBeGreaterThan(0);
    expect(r.causes).toEqual([]);
  });
  test("unknown sound or context does not produce a guessed part", () => {
    expect(run("not_sure", "cold_start").needClue).toBe(true);
    expect(run("knock", "not_sure").causes).toEqual([]);
  });
  test("EV never receives engine-only candidates or red oil question option", () => {
    const area = findArea("noise", "electric")!;
    expect(
      area.causes.some((c) =>
        ["engine_knock", "start_clunk", "aux_belt", "timing_chain"].includes(c.id),
      ),
    ).toBe(false);
    expect(
      area.questions.find((q) => q.id === "severity")!.options.some((o) => o.id === "oil_warning"),
    ).toBe(false);
  });
  test("plain language identifies start, idle and acceleration without forcing conflicting timing", () => {
    for (const [text, when] of [
      ["knocking on start", "startup"],
      ["knocking sound when I start it", "startup"],
      ["knocking at idle", "idle"],
      ["whistle under load", "accelerating"],
      ["cold start rattle", "cold_start"],
    ]) {
      const r = readDescription(text, "diesel");
      expect(r.area?.id).toBe("noise");
      expect(r.answers).toContainEqual(pick("when", when));
    }
    expect(
      readDescription("knock at idle but not when accelerating", "diesel").answers.some(
        (x) => x.questionId === "when",
      ),
    ).toBe(false);
    expect(
      readDescription("knock, not a squeal on startup", "diesel").answers.some(
        (x) => x.questionId === "sound",
      ),
    ).toBe(false);
  });
  test("a deep knock located at the engine is never ruled out simply because the car is moving", () => {
    for (const when of ["speed", "turning", "bumps", "accelerating"]) {
      const r = run("knock", when, "engine_bay");
      expect(r.causes[0]?.id).toBe("engine_knock");
      expect(r.urgency).toBe("stop");
      expect(r.dangers.length).toBeGreaterThan(0);
    }
    expect(run("knock", "turning", "wheel").causes[0]?.id).toBe("cv_joint");
  });
  test("affirmative severe descriptions raise an early safety warning; RPM alone is ambiguous", () => {
    const r = readDescription("heavy persistent knock at idle", "diesel");
    expect(r.answers).toContainEqual(pick("severity", "heavy_knock"));
    expect(diagnose(r.area!, r.answers).urgency).toBe("stop");
    expect(
      readDescription("knocking at 2000 rpm", "diesel").answers.some(
        (a) => a.questionId === "when",
      ),
    ).toBe(false);
    expect(readDescription("knocking revving while parked", "diesel").answers).toContainEqual(
      pick("when", "revving"),
    );
    expect(
      readDescription("not a heavy knock at idle", "diesel").answers.some(
        (a) => a.questionId === "severity",
      ),
    ).toBe(false);
  });
  test("steering wheel isn't the road wheel; conflicting locations stay unanswered", () => {
    const steering = readDescription("engine knocking when turning the steering wheel", "diesel");
    expect(steering.answers).toContainEqual(pick("where", "engine_bay"));
    const unclear = readDescription("knock at engine and front wheel", "diesel");
    expect(unclear.answers.some((a) => a.questionId === "where")).toBe(false);
  });
});
