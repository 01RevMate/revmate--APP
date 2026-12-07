import { expect, test } from "bun:test";
import { isSwapAdvertResume, onboardingDestination } from "../src/lib/onboardingGoals";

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
  expect(onboardingDestination("community")).toBe("/?view=community");
});
test("research choice opens the fault library", () => {
  expect(onboardingDestination("help")).toBe("/issues");
});

test("welcome preserves only the exact pending swap listing instead of a generic destination", () => {
  expect(isSwapAdvertResume("/sell", true)).toBe(true);
  expect(isSwapAdvertResume("/sell/", "true")).toBe(true);
  expect(isSwapAdvertResume("/sell", false)).toBe(false);
  expect(isSwapAdvertResume("/sell", undefined)).toBe(false);
  expect(isSwapAdvertResume("/sell", "1")).toBe(false);
  expect(isSwapAdvertResume("/swaps", true)).toBe(false);
  expect(isSwapAdvertResume("/sell/other", true)).toBe(false);
  expect(isSwapAdvertResume("https://example.invalid/sell", true)).toBe(false);
});
