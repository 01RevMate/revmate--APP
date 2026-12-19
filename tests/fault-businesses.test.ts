import { describe, expect, it } from "bun:test";
import { faultCategories, pickFaultBusinesses } from "../src/lib/faultBusinesses";
import type { SearchResult } from "../src/lib/businessDiscovery";

const biz = (over: Partial<SearchResult>): SearchResult =>
  ({
    id: Math.random().toString(36).slice(2),
    name: "Test Garage",
    category: "garage",
    description: "",
    services: [],
    serves_nationwide: false,
    coverage: null,
    trust_level: "new",
    promoted: false,
    ...over,
  }) as SearchResult;

describe("faultCategories", () => {
  it("maps faults to the right kinds of business", () => {
    expect(faultCategories("tyres_wheels", "petrol", false)).toEqual(["tyres", "alignment"]);
    expect(faultCategories("electrical", null, false)[0]).toBe("auto_electrician");
  });
  it("shows nothing for 'something else'", () => {
    expect(faultCategories("other", "petrol", false)).toEqual([]);
  });
  it("EVs get EV specialists, not ordinary engine garages", () => {
    expect(faultCategories("engine", "electric", false)).toEqual(["ev_specialist"]);
    expect(faultCategories("brakes", "electric", false)).toContain("garage");
  });
  it("adds recovery when it's not safe to drive", () => {
    expect(faultCategories("brakes", "diesel", true)).toContain("recovery");
  });
});

describe("pickFaultBusinesses", () => {
  const cats = faultCategories("brakes", "petrol", false);
  it("only keeps the right kind of business in the member's area", () => {
    const rows = [
      biz({ name: "Near", coverage: "based_here" }),
      biz({ name: "Wrong kind", category: "detailing", coverage: "based_here" }),
      biz({ name: "Maybe", coverage: "check" }),
      biz({ name: "Far", coverage: null }),
      biz({ name: "UK", coverage: "nationwide", serves_nationwide: true }),
    ];
    expect(
      pickFaultBusinesses(rows, { categories: cats, hasArea: true }).map((b) => b.name),
    ).toEqual(["Near", "UK"]);
  });
  it("without an area, only nationwide businesses show", () => {
    const rows = [biz({ name: "Local" }), biz({ name: "UK", serves_nationwide: true })];
    expect(
      pickFaultBusinesses(rows, { categories: cats, hasArea: false }).map((b) => b.name),
    ).toEqual(["UK"]);
  });
  it("make specialists only for their make, and no 'caution' businesses", () => {
    const rows = [
      biz({
        name: "BMW Spec",
        category: "specialist",
        description: "BMW and Mini",
        coverage: "based_here",
      }),
      biz({
        name: "Audi Spec",
        category: "specialist",
        description: "Audi only",
        coverage: "based_here",
      }),
      biz({ name: "Dodgy", coverage: "based_here", trust_level: "caution" }),
    ];
    const engine = faultCategories("engine", "diesel", false);
    expect(
      pickFaultBusinesses(rows, { categories: engine, hasArea: true, make: "BMW" }).map(
        (b) => b.name,
      ),
    ).toEqual(["BMW Spec"]);
  });
  it("shows nothing when nothing fits", () => {
    expect(
      pickFaultBusinesses([biz({ category: "car_wash", coverage: "based_here" })], {
        categories: cats,
        hasArea: true,
      }),
    ).toEqual([]);
  });
});
