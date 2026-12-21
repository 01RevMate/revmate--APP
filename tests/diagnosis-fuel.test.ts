import { describe, expect, test } from "bun:test";
import { AREAS, diagnose, findArea, powertrainFromText } from "../src/lib/diagnosis";

const words = (s: string) => s.toLowerCase();

describe("cause wording fits the fuel", () => {
  test("a diesel never mentions spark plugs or coil packs", () => {
    for (const a of AREAS) {
      const area = findArea(a.id, "diesel");
      for (const c of area?.causes ?? []) {
        const text = words(`${c.name} ${c.explain} ${c.check}`).replace("no spark plugs", "");
        expect(text).not.toContain("spark plug");
        expect(text).not.toContain("coil pack");
      }
    }
  });

  test("diesel misfire names injectors, petrol names spark plugs", () => {
    const d = findArea("warning_light", "diesel")!.causes.find((c) => c.id === "misfire")!;
    const p = findArea("warning_light", "petrol")!.causes.find((c) => c.id === "misfire")!;
    expect(d.name).toContain("injector");
    expect(p.name).toContain("spark plug");
  });

  test("an unknown fuel gets neutral wording", () => {
    const u = findArea("warning_light", null)!.causes.find((c) => c.id === "misfire")!;
    expect(words(u.name)).not.toContain("spark");
  });

  test("diesel result keeps the diesel wording", () => {
    const area = findArea("warning_light", "diesel")!;
    const r = diagnose(area, [
      { questionId: "which", optionId: "engine" },
      { questionId: "flashing", optionId: "flashing" },
    ]);
    const m = r.causes.find((c) => c.id === "misfire");
    expect(m?.name).toContain("injector");
  });
});

describe("fuel from engine wording", () => {
  test.each([
    ["420d M Sport", "diesel"],
    ["2.0 TDI", "diesel"],
    ["xDrive30d", "diesel"],
    ["1.5 dCi", "diesel"],
    ["1.0 EcoBoost", "petrol"],
    ["320i", "petrol"],
    ["M Sport", null],
    ["", null],
  ])("%s → %s", (text, want) => {
    expect(powertrainFromText(text)).toBe(want as never);
  });
});
