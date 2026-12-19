import { describe, expect, it } from "bun:test";
import { parseStoredAttribution } from "../src/lib/attribution";

const now = Date.UTC(2026, 11, 19);
const raw = (a: object, t: number) => JSON.stringify({ a, t });

describe("parseStoredAttribution", () => {
  it("reads a fresh campaign", () => {
    expect(
      parseStoredAttribution(
        raw(
          { campaign: "sell", source: "facebook", medium: null, landing: "/go/sell" },
          now - 86400000,
        ),
        now,
      ),
    ).toEqual({ campaign: "sell", source: "facebook", medium: null, landing: "/go/sell" });
  });
  it("forgets after 7 days", () => {
    expect(parseStoredAttribution(raw({ campaign: "sell" }, now - 8 * 86400000), now)).toBeNull();
  });
  it("drops unsafe values and empty entries", () => {
    expect(
      parseStoredAttribution(raw({ campaign: "<script>", source: null }, now), now),
    ).toBeNull();
    expect(
      parseStoredAttribution(raw({ campaign: "sell", landing: "https://evil.test" }, now), now)
        ?.landing,
    ).toBe("/");
    expect(parseStoredAttribution("not json", now)).toBeNull();
    expect(parseStoredAttribution(null, now)).toBeNull();
  });
});
