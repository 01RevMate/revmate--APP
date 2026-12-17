import { expect, test } from "bun:test";
import { suggestUsername } from "../src/lib/usernames";

test("suggests a tidy username from the email", () => {
  expect(suggestUsername("Dan.M3+cars@example.com")).toBe("dan.m3");
  expect(suggestUsername("..a-b-c..@example.com")).toBe("abc");
  expect(suggestUsername("ab@example.com")).toBe("");
  expect(suggestUsername("")).toBe("");
});
