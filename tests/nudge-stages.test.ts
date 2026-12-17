import { describe, expect, test } from "bun:test";
import { EMPTY_NUDGES, INSTALL_AFTER_MS, nextNudge, PUSH_AFTER_MS } from "../src/lib/nudgeStages";

const now = 10_000_000_000;
const base = { now, pushWanted: true, installWanted: true, shownThisVisit: null };

describe("staged prompts", () => {
  test("nothing while a new member first looks at the feed", () => {
    expect(nextNudge({ ...EMPTY_NUDGES, firstSeenAt: now - 30_000 }, base)).toBeNull();
    expect(nextNudge(EMPTY_NUDGES, base)).toBeNull();
  });
  test("notifications after a short look, or straight after posting an advert", () => {
    expect(nextNudge({ ...EMPTY_NUDGES, firstSeenAt: now - PUSH_AFTER_MS }, base)).toBe("push");
    expect(nextNudge({ ...EMPTY_NUDGES, firstSeenAt: now, activeAt: now, activeReason: "advert" }, base)).toBe("push");
  });
  test("Home Screen only once notifications are answered, and on a later day", () => {
    const answered = { ...EMPTY_NUDGES, firstSeenAt: now - 2 * INSTALL_AFTER_MS, pushDoneAt: now - 60_000 };
    expect(nextNudge(answered, { ...base, pushWanted: false })).toBeNull();
    expect(nextNudge({ ...answered, pushDoneAt: now - INSTALL_AFTER_MS }, { ...base, pushWanted: false })).toBe("install");
    expect(nextNudge({ ...answered, pushDoneAt: now - INSTALL_AFTER_MS }, base)).toBe("push");
  });
  test("never two different prompts in one visit", () => {
    const ready = { ...EMPTY_NUDGES, firstSeenAt: now - 2 * INSTALL_AFTER_MS };
    expect(nextNudge(ready, { ...base, pushWanted: false, shownThisVisit: "push" })).toBeNull();
    expect(nextNudge(ready, { ...base, shownThisVisit: "install" })).toBeNull();
    expect(nextNudge(ready, { ...base, shownThisVisit: "push" })).toBe("push");
  });
  test("nothing when neither is possible here", () => {
    expect(nextNudge({ ...EMPTY_NUDGES, firstSeenAt: 0 }, { ...base, pushWanted: false, installWanted: false })).toBeNull();
  });
});
