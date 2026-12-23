import { describe, expect, it } from "bun:test";
import { forSalePath, makeFromSlug, modelFromTitle, slugify } from "../src/lib/makeModelPages";

describe("Make/model pages", () => {
  it("makes tidy slugs", () => {
    expect(slugify("Land Rover")).toBe("land-rover");
    expect(forSalePath("BMW", "3 Series")).toBe("/cars-for-sale/bmw/3-series");
  });
  it("finds the make from a slug", () => {
    expect(makeFromSlug("land-rover")).toBe("Land Rover");
    expect(makeFromSlug("not-a-make")).toBeNull();
  });
  it("reads the model from a title", () => {
    expect(modelFromTitle("Audi A5 Sline", "Audi")).toBe("A5");
    expect(modelFromTitle("My car", "Audi")).toBeNull();
  });
});
