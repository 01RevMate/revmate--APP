import { describe, expect, test } from "bun:test";
import { bottomNavTop, type BottomNavViewport } from "../src/lib/bottomNavViewport";
const full: BottomNavViewport = {
  visualHeight: 850,
  visualOffsetTop: 0,
  scale: 1,
  layoutHeight: 850,
  innerHeight: 850,
  barHeight: 80,
};
describe("bottom navigation visible viewport", () => {
  test("normal visible viewport matches original bottom anchor", () => {
    expect(bottomNavTop(full)).toBe(770);
  });
  test("stale shorter layout viewport no longer leaves 110px below the bar", () => {
    expect(bottomNavTop({ ...full, layoutHeight: 740, innerHeight: 740 })).toBe(770);
  });
  test("keyboard reduces visible viewport even if layout size is unchanged", () => {
    expect(bottomNavTop({ ...full, visualHeight: 500 })).toBe(420);
  });
  test("visual viewport may pan after focus: use its offset", () => {
    expect(bottomNavTop({ ...full, visualHeight: 500, visualOffsetTop: 200 })).toBe(620);
  });
  test("rubber-band offset cannot pull down/up a stationary bar", () => {
    expect(bottomNavTop({ ...full, visualOffsetTop: -20 })).toBe(770);
  });
  test("pinch zoom, temporary zero values, non-finite and implausible measurements fall back", () => {
    for (const overrides of [
      { scale: 1.5 },
      { scale: 0.8 },
      { layoutHeight: 0 },
      { innerHeight: 0 },
      { barHeight: 0 },
      { visualHeight: 0 },
      { visualHeight: 50 },
      { visualHeight: 5000 },
      { visualHeight: NaN },
      { visualOffsetTop: Infinity },
    ])
      expect(bottomNavTop({ ...full, ...overrides })).toBeNull();
  });
});
