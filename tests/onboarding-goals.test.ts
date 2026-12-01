import { expect, test } from "bun:test";
import { onboardingDestination } from "../src/lib/onboardingGoals";

test("swap choice opens the dedicated swap feed", () => {
  expect(onboardingDestination("swaps")).toBe("/swaps");
});
test("selling choice starts an advert", () => {
  expect(onboardingDestination("sell")).toBe("/sell");
});
test("buying choice opens Buy & Sell", () => {
  expect(onboardingDestination("buy")).toBe("/marketplace");
});
test("feed choice opens the community home", () => {
  expect(onboardingDestination("community")).toBe("/");
});
test("research choice opens the fault library", () => {
  expect(onboardingDestination("help")).toBe("/issues");
});