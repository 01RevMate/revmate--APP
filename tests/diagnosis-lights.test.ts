import { describe, expect, test } from "bun:test";
import { diagnose, findArea, questionsFor, type Answer } from "../src/lib/diagnosis";

const pick = (questionId: string, optionId: string): Answer => ({ questionId, optionId });

function top(powertrain: "petrol" | "diesel" | "electric", answers: Answer[]) {
  const area = findArea("warning_light", powertrain)!;
  return diagnose(area, answers);
}

describe("warning lights", () => {
  test("every light option points at a cause that exists for that car", () => {
    for (const pt of ["petrol", "diesel", "hybrid", "electric"] as const) {
      const area = findArea("warning_light", pt)!;
      const ids = new Set(area.causes.map((c) => c.id));
      for (const q of area.questions)
        for (const o of q.options)
          if (q.id === "which" && o.weights)
            expect(Object.keys(o.weights).some((id) => ids.has(id))).toBe(true);
    }
  });

  test("each light leads to its own cause", () => {
    const cases: [string, string][] = [
      ["oil_level", "oil_level"],
      ["pads", "pads_worn"],
      ["steering", "power_steering"],
      ["epb", "epb"],
      ["traction", "traction"],
      ["epc", "epc"],
      ["gearbox", "gearbox"],
      ["key", "key_light"],
      ["bulb", "bulb"],
      ["service", "service_due"],
    ];
    for (const [light, cause] of cases)
      expect(top("petrol", [pick("which", light)]).causes[0].id).toBe(cause);
  });

  test("a light only on at start-up is the normal bulb check", () => {
    const r = top("petrol", [pick("which", "engine"), pick("flashing", "start_only")]);
    expect(r.causes[0].id).toBe("info_light");
  });

  test("green or blue skips the fault questions", () => {
    const area = findArea("warning_light", "petrol")!;
    const left = questionsFor(area, [pick("which", "info")]).map((q) => q.id);
    expect(left).toEqual(["which"]);
  });

  test("tyre light flashing then steady points at the sensor, not pressure", () => {
    const r = top("petrol", [pick("which", "tyre"), pick("flashing", "flash_then_steady")]);
    expect(r.causes[0].id).toBe("tpms_fault");
  });

  test("red brake and ABS together warns to stop", () => {
    const r = top("petrol", [pick("which", "brake"), pick("others", "brake_abs")]);
    expect(r.causes[0].id).toBe("brake_warning");
    expect(r.dangers.length).toBe(1);
  });

  test("EVs get no engine-only lights", () => {
    const which = findArea("warning_light", "electric")!.questions.find((q) => q.id === "which")!;
    const ids = which.options.map((o) => o.id);
    for (const id of ["engine", "oil", "oil_level", "epc", "gearbox", "dpf"])
      expect(ids).not.toContain(id);
    expect(ids).toContain("ev_check");
    expect(ids).toContain("steering");
  });

  test("lots of lights at once on an EV points at the 12V battery", () => {
    const r = top("electric", [pick("which", "not_sure"), pick("others", "lots")]);
    expect(r.causes[0].id).toBe("ev_12v");
  });
});
