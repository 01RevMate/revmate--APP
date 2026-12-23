import { describe, expect, test } from "bun:test";
import { factSpans } from "@/components/ListingSpecSheet";

describe("advert key facts grid", () => {
  test("every row is full, whatever the number of facts", () => {
    for (let n = 1; n <= 6; n++) {
      const spans = factSpans(n);
      expect(spans).toHaveLength(n);
      expect(spans.reduce((a, b) => a + b, 0) % 6).toBe(0);
    }
  });
});
