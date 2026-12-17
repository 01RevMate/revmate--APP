import { expect, test } from "bun:test";
import { carFilterGaps, NO_CAR_FILTERS } from "../src/lib/carFilters";
import type { MarketListing } from "../src/lib/marketplace";

const car = (extra: Partial<MarketListing>) =>
  ({ type: "car", make: "BMW", model: "320d", year: 2012, mileage: 98000, fuel_type: null, transmission: "manual", ...extra }) as MarketListing;

test("a clear match has no gaps", () => {
  expect(carFilterGaps(car({ fuel_type: "diesel" }), { ...NO_CAR_FILTERS, fuel: "diesel" })).toEqual([]);
});
test("a missing detail is a gap, not a hide", () => {
  expect(carFilterGaps(car({}), { ...NO_CAR_FILTERS, fuel: "diesel", gearbox: "manual" })).toEqual(["fuel"]);
});
test("a known mismatch is hidden", () => {
  expect(carFilterGaps(car({ fuel_type: "petrol" }), { ...NO_CAR_FILTERS, fuel: "diesel" })).toBeNull();
  expect(carFilterGaps(car({}), { ...NO_CAR_FILTERS, make: "Ford" })).toBeNull();
  expect(carFilterGaps(car({ mileage: 150000 }), { ...NO_CAR_FILTERS, maxMileage: "100000" })).toBeNull();
});
test("parts never match car filters", () => {
  expect(carFilterGaps({ type: "part" } as MarketListing, { ...NO_CAR_FILTERS, fuel: "diesel" })).toBeNull();
});
