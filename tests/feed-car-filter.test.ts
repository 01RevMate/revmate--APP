import { describe, expect, test } from "bun:test";
import { brandChoices, brandSummary, carChoices, feedFilterCarId } from "../src/lib/feedCarFilter";

const cars = [
  { id: "vw", make: "Volkswagen", model: "Scirocco", nickname: "Rocco" },
  { id: "bmw", make: "BMW", model: "420d", nickname: "" },
  { id: "vw2", make: " volkswagen ", model: "Golf", nickname: null },
];

describe("Same Brand / My Car filter", () => {
  test("defaults to every current car", () => {
    expect(feedFilterCarId("same_brand", null, cars)).toBeNull();
    expect(feedFilterCarId("my_car", null, cars)).toBeNull();
  });
  test("only an explicit pick narrows it, on those tabs only", () => {
    expect(feedFilterCarId("same_brand", "bmw", cars)).toBe("bmw");
    expect(feedFilterCarId("all", "bmw", cars)).toBeNull();
    expect(feedFilterCarId("same_brand", "sold-car", cars)).toBeNull();
  });
  test("one chip per brand, one per car", () => {
    expect(brandChoices(cars)).toEqual([
      { carId: "bmw", label: "BMW" },
      { carId: "vw", label: "Volkswagen" },
    ]);
    expect(carChoices(cars).map((c) => c.label)).toEqual(["Rocco", "BMW 420d", "volkswagen Golf"]);
    expect(brandSummary(cars)).toBe("BMW and Volkswagen");
  });
});
