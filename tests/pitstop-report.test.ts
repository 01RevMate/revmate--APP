import { describe, expect, test } from "bun:test";
import { readFileSync } from "fs";

// The Pit Stop viewer must never let the report sheet's target move: the
// report and optional block go to the Pit Stop and member shown when the
// flag was tapped. Behaviour was checked in a mocked browser; these guard
// the code shape that makes it so.
const src = readFileSync(`${import.meta.dir}/../src/components/Stories.tsx`, "utf8");
const sheet = readFileSync(`${import.meta.dir}/../src/components/ReportSheet.tsx`, "utf8");

describe("Pit Stop reporting", () => {
  test("the report target is a snapshot, never the live story", () => {
    const report = src.slice(src.indexOf("<ReportSheet"));
    expect(report).toContain("targetId={reporting.story.id}");
    expect(report).toContain("authorId={reporting.story.user_id}");
    expect(report).toContain("authorName={displayUsernameWithoutAt(reporting.username)");
    expect(report).not.toMatch(/targetId=\{story\.id\}|authorId=\{story\.user_id\}/);
  });

  test("next, previous, keys, timer and video end are frozen while reporting", () => {
    expect(src).toMatch(/function next\(\) \{\s+if \(frozen\(\)/);
    expect(src).toMatch(/function previous\(\) \{\s+if \(frozen\(\)\) return;/);
    expect(src).toMatch(/function onKey[\s\S]*?if \(frozen\(\) \|\| e\.defaultPrevented\) return;/);
    expect(src).toContain("const halted = paused || reporting !== null;");
    expect(src).toMatch(/openReport\(\)[\s\S]*?v\?\.pause\(\)/);
  });

  test("near-end photo waits out the after-report pause instead of stalling", () => {
    expect(src).toMatch(
      /if \(value >= 1\) \{[\s\S]*?if \(frozen\(\)\) return;\s+window\.clearInterval\(timer\);/,
    );
  });

  test("late events from an earlier photo or video are ignored", () => {
    expect(src).toMatch(/if \(reportingRef\.current \|\| activeIdRef\.current !== id\) return;/);
    expect(src).toMatch(
      /onTimeUpdate[\s\S]*?if \(activeIdRef\.current !== story\.id \|\| videoRef\.current !== el\) return;/,
    );
    expect(src).toContain("onEnded={(e) => videoEnded(story.id, e.currentTarget)}");
    expect(src).toMatch(
      /function videoEnded[\s\S]*?activeIdRef\.current !== id \|\| videoRef\.current !== el\) return;/,
    );
  });

  test("the report ref is set synchronously on open and close", () => {
    expect(src).toMatch(/reportingRef\.current = snap;\s+setReporting\(snap\);/);
    expect(src).toMatch(/reportingRef\.current = null;\s+setReporting\(null\);/);
    expect(src).not.toMatch(/reportingRef\.current = reporting;/);
  });

  test("a new photo starts its timer from 0", () => {
    expect(src).toMatch(
      /if \(story && progressRef\.current\.id !== story\.id\)\s+progressRef\.current = \{ id: story\.id, value: 0 \};/,
    );
    expect(src).toContain(
      "const started = Date.now() - progressRef.current.value * IMAGE_STORY_MS;",
    );
  });

  test("copy says Pit Stop", () => {
    expect(sheet).toContain('story: "Pit Stop"');
  });
});
