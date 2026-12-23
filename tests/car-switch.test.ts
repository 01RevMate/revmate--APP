import { describe, expect, it } from "bun:test";
import { makeOf, parseSwitchPost, switchPostBody } from "../src/lib/carSwitch";

describe("Switched posts", () => {
  it("writes and reads old → new with logos", () => {
    const body = switchPostBody(
      { make: "BMW", model: "420d" },
      { make: "Volkswagen", model: "Golf GTI" },
      "Wanted a hatch",
    );
    const p = parseSwitchPost(body)!;
    expect(p.from).toBe("BMW 420d");
    expect(p.to).toBe("Volkswagen Golf GTI");
    expect(p.fromMake).toBe("BMW");
    expect(p.toMake).toBe("Volkswagen");
    expect(p.rest).toBe("Wanted a hatch");
  });
  it("prefers the longest make", () => {
    expect(makeOf("Land Rover Defender")).toBe("Land Rover");
  });
  it("ignores ordinary posts", () => {
    expect(parseSwitchPost("Switched my wheels today")).toBeNull();
    expect(parseSwitchPost(null)).toBeNull();
  });
});
