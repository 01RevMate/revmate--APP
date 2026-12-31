// RevMate is 18+, confirmed by a tick. No screen asks for a date of birth.
import { expect, test } from "bun:test";
import { readFileSync } from "fs";
import { MIN_AGE } from "../src/lib/legal";

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("the joining age is 18", () => {
  expect(MIN_AGE).toBe(18);
});

test("sign-up has no birthday step and sends no date of birth", () => {
  const signup = read("src/routes/signup.tsx");
  expect(signup).not.toMatch(/birth/i);
  expect(signup).toContain("I confirm I'm {MIN_AGE} or over");
});

test("the terms pop-up never asks for a date of birth", () => {
  const gate = read("src/components/ConsentGate.tsx");
  expect(gate).not.toMatch(/birth/i);
  expect(gate).toContain("I confirm I'm {MIN_AGE} or over");
  expect(gate).toContain("needsTerms && !onLegalPage");
});
