import { describe, expect, it } from "bun:test";
import { conditionFromText, listingCondition } from "../src/lib/carCondition";

describe("Car condition badge", () => {
  it("reads non-runners from wording", () => {
    expect(conditionFromText("Non runner, needs a new clutch")).toBe("non_runner");
    expect(conditionFromText("Car won't start, battery?")).toBe("non_runner");
    expect(conditionFromText("non-runner")).toBe("non_runner");
  });
  it("reads spares or repairs", () => {
    expect(conditionFromText("Selling as spares or repairs")).toBe("spares_repairs");
    expect(conditionFromText("Spares/repairs only")).toBe("spares_repairs");
    expect(conditionFromText("Spares & repairs")).toBe("spares_repairs");
  });
  it("leaves normal adverts alone", () => {
    expect(conditionFromText("Runs and drives perfect, new tyres")).toBeNull();
    expect(conditionFromText("Comes with spare wheel")).toBeNull();
  });
  it("prefers the saved choice and ignores parts", () => {
    expect(listingCondition({ type: "car", car_condition: "spares_repairs", description: "won't start" })).toBe("spares_repairs");
    expect(listingCondition({ type: "part", description: "spares or repairs" })).toBeNull();
  });
});
