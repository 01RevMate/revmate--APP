import { describe, expect, it } from "bun:test";
import { appendSwapTags, compareSwap, isSwapListing, swapEditFields, swapFields, swapTags } from "../src/lib/swaps";

describe("swap adverts", () => {
  it("clears swap wishes when an advert is not open to swaps", () => {
    expect(swapFields({ open_to_swaps: false, swap_wanted: "Golf R" })).toEqual({ ok: true, fields: { open_to_swaps: false, swap_wanted: null } });
  });
  it("lets car owners see swap ideas without choosing a target car", () => {
    expect(swapFields({ open_to_swaps: true, swap_wanted: " " })).toEqual({ ok: true, fields: { open_to_swaps: true, swap_wanted: "Open to ideas — show me what you’d swap." } });
  });
  it("limits swap wishes to 600 characters", () => {
    expect(swapFields({ open_to_swaps: true, swap_wanted: "a".repeat(600) }).ok).toBe(true);
    expect(swapFields({ open_to_swaps: true, swap_wanted: "a".repeat(601) }).ok).toBe(false);
  });
  it("compares parts in the advert with parts the seller wants", () => {
    expect(compareSwap("Coilovers, alloys, Recaro seats and a full exhaust", "Want wheels, a turbo and a remap")).toEqual({
      offered: ["Wheels", "Coilovers", "Exhaust", "Seats"],
      wanted: ["Wheels", "Turbo", "ECU or remap"],
      shared: ["Wheels"],
      offeredOnly: ["Coilovers", "Exhaust", "Seats"],
      wantedOnly: ["Turbo", "ECU or remap"],
    });
  });
});
it("swaps are cars only: a part listing is saved with swaps off", () => {
  const r = swapFields({ open_to_swaps: true, swap_wanted: "coilovers" }, "part");
  expect(r).toEqual({ ok: true, fields: { open_to_swaps: false, swap_wanted: null } });
});
it("a car listing can be open to swaps", () => {
  const r = swapFields({ open_to_swaps: true, swap_wanted: "a Golf R" }, "car");
  expect(r.ok && r.fields.open_to_swaps).toBe(true);
});

it("converting a sale advert changes swap details on the same advert and preserves car information", () => {
  const advert = { id: "existing-advert", title: "Ford Fiesta", photos: ["photo.jpg"], mileage: 98000, price: 3500, description: "Service history #manual", damage_marks: [{ view: "left", kind: "Dent" }], open_to_swaps: false };
  const result = swapEditFields({ open_to_swaps: true, swap_wanted: "Volkswagen Golf" }, "car", advert.description, "#hatchback");
  if (!result.ok) throw new Error(result.error);
  const updated = { ...advert, ...result.fields };
  expect(updated.id).toBe("existing-advert");
  expect(updated.photos).toEqual(["photo.jpg"]);
  expect(updated.mileage).toBe(98000);
  expect(updated.price).toBe(3500);
  expect(updated.damage_marks).toEqual(advert.damage_marks);
  expect(updated.description).toBe("Service history #manual\n\n#hatchback");
  expect(updated.open_to_swaps).toBe(true);
  expect(updated.swap_wanted).toBe("Volkswagen Golf");
});

it("the swap feed includes active car swaps but not parts, sold cars or sale-only cars", () => {
  expect(isSwapListing({ type: "car", open_to_swaps: true, status: "active" })).toBe(true);
  expect(isSwapListing({ type: "part", open_to_swaps: true, status: "active" })).toBe(false);
  expect(isSwapListing({ type: "car", open_to_swaps: true, status: "sold" })).toBe(false);
  expect(isSwapListing({ type: "car", open_to_swaps: false, status: "active" })).toBe(false);
});
it("swap tags are deduplicated and remain part of the saved description", () => {
  expect(appendSwapTags("Clean car #Drift", "drift, #GolfR manual")).toBe("Clean car #Drift\n\n#golfr #manual");
  expect(swapTags("Clean car #Drift #drift #GolfR")).toEqual(["drift", "golfr"]);
});
