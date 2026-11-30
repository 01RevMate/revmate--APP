import { expect, test } from "bun:test";
import { SWAP_ADVERT_STEPS, swapAdvertValue, swapCarError, swapValueLabel } from "../src/lib/swapAdvert";

test("posting a swap has five steps", () => { expect(SWAP_ADVERT_STEPS.length).toBe(5); });
test("open swap adverts have no price even after entering a guide", () => { expect(swapAdvertValue("open", "5000")).toBeNull(); });
test("a swap value is optional but a selected guide must be valid", () => {
  expect(swapAdvertValue("guide", "£5,000")).toBe(5000);
  expect(() => swapAdvertValue("guide", "")).toThrow();
  expect(() => swapAdvertValue("guide", "-50")).toThrow();
});
test("a car invitation needs make, model, year and mileage", () => {
  expect(swapCarError("Ford", "Fiesta", "2015", "98000")).toBeNull();
  expect(swapCarError("", "Fiesta", "2015", "98000")).not.toBeNull();
  expect(swapCarError("Ford", "Fiesta", "2015", "")).not.toBeNull();
});
test("no-price swaps never appear as free cars", () => { expect(swapValueLabel(null)).not.toContain("£0"); });