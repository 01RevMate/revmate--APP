import { expect, test } from "bun:test";
import { garageFuelFor, garageNicknameFor, SELL_ADVERT_STEPS, sellAdvertPrice, SWAP_ADVERT_STEPS, swapAdvertValue, swapCarError, swapValueLabel, tidyMake } from "../src/lib/swapAdvert";
import { canonicalApprovedVehicleMake } from "../src/lib/approvedVehicleMakes";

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
test("selling a car also has five steps", () => { expect(SELL_ADVERT_STEPS.length).toBe(5); });
test("a car for sale needs a real asking price", () => {
  expect(sellAdvertPrice("£4,995")).toBe(4995);
  expect(() => sellAdvertPrice("")).toThrow();
  expect(() => sellAdvertPrice("0")).toThrow();
  expect(() => sellAdvertPrice("4.5k")).toThrow();
});
test("advert fuel maps onto garage fuel", () => {
  expect(garageFuelFor("plug_in_hybrid")).toBe("hybrid");
  expect(garageFuelFor("diesel")).toBe("diesel");
  expect(garageFuelFor(null)).toBeUndefined();
  expect(garageFuelFor("hydrogen")).toBe("other");
});
test("garage nickname comes from year and model", () => {
  expect(garageNicknameFor("2016", " Golf ")).toBe("2016 Golf");
  expect(garageNicknameFor("", "")).toBe("My car");
});

test("typed makes are tidied to the app's make names", () => {
  expect(tidyMake("vw", canonicalApprovedVehicleMake)).toBe("Volkswagen");
  expect(tidyMake(" bmw ", canonicalApprovedVehicleMake)).toBe("BMW");
  expect(tidyMake("merc", canonicalApprovedVehicleMake)).toBe("Mercedes-Benz");
  expect(tidyMake("land  rover", canonicalApprovedVehicleMake)).toBe("Land Rover");
  expect(tidyMake("Made Up Motors", canonicalApprovedVehicleMake)).toBe("Made Up Motors");
});
