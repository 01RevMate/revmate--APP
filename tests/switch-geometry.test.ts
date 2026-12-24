import { describe, expect, test } from "bun:test";
import { readFileSync, readdirSync, statSync } from "fs";
import { join } from "path";

// Guards the switch fix: one owner of the thumb's position.
const root = join(import.meta.dir, "..");
const css = readFileSync(join(root, "src/styles.css"), "utf8");
const files = (dir: string): string[] =>
  readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? files(p) : /\.tsx$/.test(f) ? [p] : [];
  });

describe("switches", () => {
  test("no app-wide [role=switch] styling that could move a thumb twice", () => {
    expect(css).not.toMatch(/\[role="?switch"?\]/);
  });
  test("the thumb is moved only by transform, from data-state", () => {
    const thumb = css.slice(
      css.indexOf(".rm-switch-thumb {"),
      css.indexOf("@media", css.indexOf(".rm-switch-thumb {")),
    );
    expect(thumb).toContain('.rm-switch-thumb[data-state="checked"]');
    expect(thumb).toContain("transform: translateX(1.75rem)");
    expect(thumb.match(/left:/g)?.length).toBe(1);
  });
  test("only the shared Switch renders role=switch; call sites add no geometry", () => {
    for (const f of files(join(root, "src"))) {
      const src = readFileSync(f, "utf8");
      if (f.endsWith("ui/switch.tsx")) continue;
      expect(`${f}: ${/role="switch"/.test(src)}`).toBe(`${f}: false`);
      for (const m of src.matchAll(/<Switch\b[^>]*>/g)) {
        expect(`${f}: ${/className=/.test(m[0])}`).toBe(`${f}: false`);
      }
    }
  });
  test("shared Switch class names can't match the generic bg-* button effects", () => {
    const sw = readFileSync(join(root, "src/components/ui/switch.tsx"), "utf8");
    expect(sw).not.toMatch(/className=\{?[^}]*bg-/);
    expect(sw).not.toMatch(/translate-x/);
  });
});
