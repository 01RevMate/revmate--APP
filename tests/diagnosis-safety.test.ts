import { describe, expect, test } from "bun:test";
import {
  AREAS,
  diagnose,
  findArea,
  gearboxAnswer,
  questionsFor,
  worse,
  type Answer,
  type Gearbox,
  type Powertrain,
} from "../src/lib/diagnosis";
import { readDescription } from "../src/lib/describeIt";
import { findCodes } from "../src/lib/faultCodes";

const pick = (questionId: string, optionId: string): Answer => ({ questionId, optionId });
function run(
  areaId: string,
  answers: Answer[],
  power: Powertrain | null = "petrol",
  gearbox: Gearbox | null = null,
) {
  const area = findArea(areaId, power, gearbox)!;
  return diagnose(area, [...gearboxAnswer(area, gearbox), ...answers]);
}
const allText = (r: ReturnType<typeof run>) =>
  [...r.dangers, ...r.causes.flatMap((c) => [c.name, c.explain, c.check])].join(" ").toLowerCase();
/** The next question the member would see. */
function nextQuestion(areaId: string, answers: Answer[], power: Powertrain | null) {
  const area = findArea(areaId, power)!;
  return questionsFor(area, answers).find((q) => !answers.some((a) => a.questionId === q.id))?.id;
}

describe("1. safety comes first", () => {
  test("battery light on with the engine running and dimming electrics: pull over, not head to a garage", () => {
    const r = run("warning_light", [
      pick("which", "battery"),
      pick("flashing", "steady"),
      pick("others", "just_one"),
      pick("driving", "dim_lights"),
    ]);
    expect(r.causes[0]!.id).toBe("charging");
    expect(r.urgency).toBe("stop");
    expect(r.causes[0]!.check.toLowerCase()).toContain("pull over");
    expect(allText(r)).not.toContain("head to a garage");
  });

  test("dimming lights while driving (electrics) says pull over", () => {
    const r = run("electrical", [pick("what", "dimming"), pick("age", "new")]);
    expect(r.urgency).toBe("stop");
    expect(allText(r)).toContain("pull over");
  });

  test("overheats in traffic: fan suspected, stop safely, never idle it hot or open a hot system", () => {
    const r = run("overheating", [
      pick("when", "traffic"),
      pick("coolant", "fine"),
      pick("other", "nothing"),
    ]);
    expect(r.causes.map((c) => c.id)).toContain("cooling_fan");
    expect(r.urgency).toBe("stop");
    expect(r.dangers[0]).toContain("pull over");
    const text = allText(r);
    expect(text).not.toContain("idle hot");
    expect(text).not.toMatch(/let it idle/);
  });

  test("no overheating advice tells anyone to idle hot or open the cap hot", () => {
    for (const p of ["petrol", "diesel", "electric"] as Powertrain[]) {
      const area = findArea("overheating", p)!;
      for (const c of area.causes) {
        expect(c.check.toLowerCase()).not.toMatch(/idle (it )?hot|let it idle/);
        expect(c.check.toLowerCase()).not.toMatch(/(^|[^r] )open the (cap|radiator)/);
      }
    }
  });

  test("suspected brake-fluid leak still says stop", () => {
    const r = run("leak", [pick("colour", "slippery_clear"), pick("where", "near_wheel")]);
    expect(r.causes[0]!.id).toBe("brake_fluid");
    expect(r.urgency).toBe("stop");
    expect(r.dangers.length).toBeGreaterThan(0);
  });

  test("red oil light that stays on still says stop", () => {
    const r = run("warning_light", [pick("which", "oil"), pick("flashing", "steady")]);
    expect(r.causes[0]!.id).toBe("oil_pressure");
    expect(r.urgency).toBe("stop");
    expect(r.dangers.length).toBeGreaterThan(0);
  });

  test("a light that went out after the start-up check is never 'not a fault' and 'don't drive' together", () => {
    for (const light of ["oil", "battery", "brake", "temp", "engine", "airbag"]) {
      const r = run("warning_light", [pick("which", light), pick("flashing", "start_only")]);
      expect(r.causes.map((c) => c.id)).toEqual(["info_light"]);
      expect(r.dangers).toEqual([]);
      expect(r.urgency).toBe("monitor");
    }
  });

  test("the start-up question asks whether it went out and stayed off", () => {
    const q = findArea("warning_light", "petrol")!.questions.find((x) => x.id === "flashing")!;
    const label = q.options.find((o) => o.id === "start_only")!.label.toLowerCase();
    expect(label).toContain("went out");
    expect(label).toContain("stayed off");
  });

  test("AI can't make it less urgent than the safety rules", () => {
    expect(worse("stop", "monitor")).toBe("stop");
    expect(worse("soon", "monitor")).toBe("soon");
    expect(worse(null, "soon")).toBe("soon");
  });
});

describe("2. confirmed car details rule causes out", () => {
  test("a confirmed conventional automatic never returns DSG mechatronics or a clutch pack", () => {
    const area = findArea("gearbox", "petrol", "auto")!;
    expect(area.causes.map((c) => c.id)).not.toContain("dsg");
    expect(area.causes.map((c) => c.id)).not.toContain("worn_clutch");
  });

  test("garage 'automatic' alone doesn't pick a type, so the type is still asked", () => {
    const area = findArea("gearbox", "petrol", null)!;
    expect(gearboxAnswer(area, null)).toEqual([]);
    const type = area.questions.find((q) => q.id === "type")!;
    expect(type.options.map((o) => o.id)).toContain("auto_unsure");
  });

  test("typing 'automatic' doesn't assume a torque converter", () => {
    const r = readDescription("my automatic jolts", "petrol");
    expect(r.answers).toContainEqual(pick("type", "auto_unsure"));
  });
});

describe("3. questions that narrow it down", () => {
  test("EV won't charge: AC-only and DC-only lead to different next questions", () => {
    const base = [pick("what", "wont_charge")];
    const ac = nextQuestion("electrical", [...base, pick("where_fails", "ac")], "electric");
    const dc = nextQuestion("electrical", [...base, pick("where_fails", "dc")], "electric");
    expect(nextQuestion("electrical", base, "electric")).toBe("where_fails");
    expect(ac).toBe("ac_settings");
    expect(dc).toBe("dc_conditions");
    expect(ac).not.toBe(dc);
  });

  test("EV won't charge never asks the battery-age question", () => {
    const area = findArea("electrical", "electric")!;
    const ids = questionsFor(area, [pick("what", "wont_charge")]).map((q) => q.id);
    expect(ids).not.toContain("age");
    expect(ids).toEqual(
      expect.arrayContaining(["where_fails", "starts", "other_chargers", "message"]),
    );
  });

  test("the battery-age question says which battery", () => {
    const q = findArea("electrical", "electric")!.questions.find((x) => x.id === "age")!;
    expect(q.text).toContain("12V");
  });

  test("AC fails everywhere but DC works points to the on-board charger, not the charge point", () => {
    const r = run(
      "electrical",
      [
        pick("what", "wont_charge"),
        pick("where_fails", "ac"),
        pick("ac_settings", "none"),
        pick("starts", "never"),
        pick("other_chargers", "fails_everywhere"),
        pick("message", "error_msg"),
      ],
      "electric",
    );
    const ids = r.causes.map((c) => c.id);
    expect(ids[0]).toBe("onboard_charger");
    expect(ids).not.toContain("ev_charging");
    expect(ids).not.toContain("dc_side");
    expect(ids).not.toContain("charge_settings");
  });

  test("works on another charger points to the charger", () => {
    const r = run(
      "electrical",
      [
        pick("what", "wont_charge"),
        pick("where_fails", "dc"),
        pick("other_chargers", "works_elsewhere"),
      ],
      "electric",
    );
    expect(r.causes[0]!.id).toBe("ev_charging");
  });

  test("small full-throttle jolt with smooth normal driving doesn't jump to a gearbox repair", () => {
    const r = run(
      "gearbox",
      [
        pick("symptom", "jerky"),
        pick("when_jerky", "hard_only"),
        pick("flare", "no"),
        pick("context", "neither"),
      ],
      "petrol",
      "auto",
    );
    expect(r.causes[0]!.id).toBe("firm_shift");
    expect(r.urgency).toBe("monitor");
  });

  test("jerky in normal driving with revs flaring points at the gearbox", () => {
    const r = run(
      "gearbox",
      [
        pick("symptom", "jerky"),
        pick("when_jerky", "normal_too"),
        pick("flare", "yes"),
        pick("context", "neither"),
      ],
      "petrol",
      "auto",
    );
    expect(r.causes[0]!.id).toBe("auto_fluid");
    expect(r.causes.map((c) => c.id)).not.toContain("firm_shift");
  });

  test("started after recent work points at adaptations", () => {
    const r = run(
      "gearbox",
      [
        pick("symptom", "jerky"),
        pick("when_jerky", "normal_too"),
        pick("flare", "no"),
        pick("context", "recent_work"),
      ],
      "petrol",
      "dsg",
    );
    expect(r.causes[0]!.id).toBe("adaptation");
  });

  test("same jolt: conventional auto vs DSG give different causes, nothing incompatible", () => {
    const answers = [
      pick("symptom", "jerky"),
      pick("when_jerky", "normal_too"),
      pick("flare", "yes"),
      pick("context", "warning"),
    ];
    const auto = run("gearbox", answers, "petrol", "auto").causes.map((c) => c.id);
    const dsg = run("gearbox", answers, "petrol", "dsg").causes.map((c) => c.id);
    expect(auto).toContain("auto_fluid");
    expect(auto).not.toContain("dsg");
    expect(dsg).toContain("dsg");
    expect(dsg).not.toContain("auto_fluid");
    for (const ids of [auto, dsg]) {
      expect(ids).not.toContain("worn_clutch");
      expect(ids).not.toContain("clutch_hydraulics");
      expect(ids).not.toContain("synchro");
    }
    expect(auto).not.toEqual(dsg);
  });

  test("manual gearbox never gets automatic causes", () => {
    const ids = run("gearbox", [pick("symptom", "jerky")], "petrol", "manual").causes.map(
      (c) => c.id,
    );
    expect(ids).not.toContain("auto_fluid");
    expect(ids).not.toContain("dsg");
    expect(ids).not.toContain("firm_shift");
  });

  test("unknown warning light, all 'Not sure': not enough information, no winner, no all-clear", () => {
    const r = run("warning_light", [
      pick("which", "not_sure"),
      pick("flashing", "not_sure"),
      pick("others", "not_sure"),
      pick("driving", "not_sure"),
    ]);
    expect(r.needClue).toBe(true);
    expect(r.causes).toEqual([]);
  });

  test("unknown light that stays on, nothing else: still asks for a clue", () => {
    const r = run("warning_light", [pick("which", "not_sure"), pick("flashing", "steady")]);
    expect(r.needClue).toBe(true);
  });

  test("puddle, all 'Not sure': not enough information", () => {
    const r = run("leak", [
      pick("colour", "not_sure"),
      pick("where", "not_sure"),
      pick("when", "not_sure"),
    ]);
    expect(r.needClue).toBe(true);
    expect(r.causes).toEqual([]);
    expect(findArea("leak")!.clue).toBeTruthy();
  });

  test("every area with a key question has a clue to ask for", () => {
    for (const a of AREAS) if (a.questions.some((q) => q.key)) expect(a.clue).toBeTruthy();
  });

  test("codes are read as clues, and model badges aren't codes", () => {
    expect(findCodes("P0420").map((c) => c.code)).toEqual(["P0420"]);
    expect(findCodes("my 420d and 330e")).toEqual([]);
    expect(findCodes("codes 600C 601D").every((c) => c.maker)).toBe(true);
  });
});

describe("cases that already worked still work", () => {
  test("sweet-smelling coolant leak", () => {
    const r = run("leak", [pick("colour", "green_pink"), pick("where", "front_middle")]);
    expect(r.causes[0]!.id).toBe("coolant_leak");
  });

  test("normal air-con water", () => {
    const r = run("leak", [
      pick("colour", "clear_water"),
      pick("where", "front_passenger"),
      pick("when", "after_ac"),
    ]);
    expect(r.causes[0]!.id).toBe("ac_water");
    expect(r.urgency).toBe("monitor");
  });

  test("clicking no-start that starts with a jump", () => {
    const r = run("wont_start", [
      pick("what", "clicks"),
      pick("conditions", "cold"),
      pick("jump", "jump_worked"),
    ]);
    expect(r.causes[0]!.id).toBe("flat_battery");
  });

  test("results never show a percentage", () => {
    const r = run("leak", [pick("colour", "green_pink")]);
    expect(allText(r)).not.toMatch(/\d+%/);
  });

  test("every cause shown says why it fits", () => {
    const r = run("noise", [pick("sound", "squeal"), pick("when", "braking")]);
    for (const c of r.causes) expect(c.why.length).toBeGreaterThan(0);
  });
});

describe("describe it in your own words", () => {
  test.each([
    [
      "X5 e-brake keeps dinging, parking brake light on, codes 600C 601D",
      "diesel",
      "warning_light",
      ["which", "epb"],
    ],
    [
      "Battery charging impossible, charge flap won't open",
      "electric",
      "electrical",
      ["what", "wont_charge"],
    ],
    [
      "engine light flashing and it's running rough",
      "petrol",
      "warning_light",
      ["flashing", "flashing"],
    ],
    ["car won't start just clicks", "petrol", "wont_start", ["what", "clicks"]],
    ["green puddle under the front", "petrol", "leak", ["colour", "green_pink"]],
    [
      "my auto jolts only under hard acceleration",
      "petrol",
      "gearbox",
      ["when_jerky", "hard_only"],
    ],
  ] as const)("%s", (text, power, area, [q, o]) => {
    const r = readDescription(text, power);
    expect(r.area?.id).toBe(area);
    expect(r.answers).toContainEqual(pick(q, o));
  });

  test("EV charge flap message is read", () => {
    const r = readDescription("charging impossible, charge flap won't open", "electric");
    expect(r.answers).toContainEqual(pick("message", "flap"));
  });
});

describe("turbo noise", () => {
  test("a whistle as you accelerate points at the turbo or a boost leak", () => {
    const r = run(
      "noise",
      [pick("sound", "whistle"), pick("when", "revving"), pick("where", "engine_bay")],
      "diesel",
    );
    expect(r.causes[0]!.id).toBe("turbo_noise");
  });
  test("EVs never get turbo answers", () => {
    expect(findArea("noise", "electric")!.causes.map((c) => c.id)).not.toContain("turbo_noise");
  });
  test("typing 'turbo whistle' is read as a noise", () => {
    const r = readDescription("turbo whistle when accelerating", "diesel");
    expect(r.area?.id).toBe("noise");
    expect(r.answers).toContainEqual(pick("sound", "whistle"));
  });
});
