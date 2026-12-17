import { expect, test } from "bun:test";
import { isAdvertSignup } from "../src/lib/pendingAdvert";

test("the saved advert only shows on sign-ups heading to the sell steps", () => {
  expect(isAdvertSignup("/sell?swap=true")).toBe(true);
  expect(isAdvertSignup("/sell?car=true")).toBe(true);
  expect(isAdvertSignup("/sell")).toBe(true);
  expect(isAdvertSignup("/businesses/manage")).toBe(false);
  expect(isAdvertSignup("/messages")).toBe(false);
  expect(isAdvertSignup("/seller-tips")).toBe(false);
  expect(isAdvertSignup(undefined)).toBe(false);
});
