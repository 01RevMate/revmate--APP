import { expect, test } from "bun:test";
import { postStrength, revLevel } from "@/lib/revLevel";

test("rev meter bands", () => {
  expect(revLevel(0).word).toBe("Idling");
  expect(revLevel(45).word).toBe("Warming up");
  expect(revLevel(75).word).toBe("Revving");
  expect(revLevel(100).word).toBe("Full revs");
});

test("post strength: a photo matters most and the tip says what's next", () => {
  const bare = postStrength({ text: "hi", photos: 0, video: false, car: false });
  expect(bare.score).toBe(0);
  expect(bare.tip).toContain("photo");
  const full = postStrength({
    text: "Fresh wash on the Golf this morning, came up mint #cleancarfriday",
    photos: 3,
    video: false,
    car: true,
  });
  expect(full.score).toBe(100);
  expect(full.tip).toBe(null);
});
