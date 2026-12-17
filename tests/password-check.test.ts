import { describe, expect, test } from "bun:test";
import {
  BREACHED_MESSAGE,
  friendlyPasswordError,
  leakListHas,
  passwordProblems,
} from "../src/lib/passwordCheck";

describe("password checks", () => {
  test("flags short, repeated and obvious passwords", () => {
    expect(passwordProblems("short")).toContain("8");
    expect(passwordProblems("aaaaaaaaa")).toContain("repeated");
    expect(passwordProblems("Password123")).toContain("easy");
    expect(passwordProblems("tractor violet harbour")).toBeNull();
  });

  test("reads a Pwned Passwords range reply", () => {
    const body =
      "0018A45C4D1DEF81644B54AB7F969B88D65:1\r\nABCDEF0123456789ABCDEF0123456789ABC:0\r\n";
    expect(leakListHas(body, "0018A45C4D1DEF81644B54AB7F969B88D65")).toBe(true);
    // Padding rows have a count of 0 and never count as a match.
    expect(leakListHas(body, "ABCDEF0123456789ABCDEF0123456789ABC")).toBe(false);
    expect(leakListHas(body, "FFFF")).toBe(false);
  });

  test("turns server password errors into plain English", () => {
    expect(
      friendlyPasswordError(
        "Password is known to be weak and easy to guess, please choose a different one.",
      ),
    ).toBe(BREACHED_MESSAGE);
    expect(
      friendlyPasswordError("Password should contain at least one character of each: abc, 123"),
    ).toContain("Your password needs to");
    expect(friendlyPasswordError("User already registered")).toBeNull();
  });
});
