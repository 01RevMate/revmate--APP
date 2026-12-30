import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
const source = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
describe("business brand identity", () => {
  test("logo wins over gallery photos and preserves aspect ratio", () => {
    const image = source("src/components/BusinessIdentityImage.tsx");
    expect(image).toContain("logo && !failed.includes(logo)");
    expect(image).toContain("identity || (photo && !failed.includes(photo)");
    expect(image).toContain("object-contain p-2");
    expect(image).toContain("setFailed");
  });
  test("directory, older directory and fault suggestions use the same identity", () => {
    expect(source("src/components/BusinessSearch.tsx")).toContain(
      "<BusinessIdentityImage logo={b.logo_url} photo={b.photo_url}",
    );
    expect(source("src/routes/businesses/index.tsx")).toMatch(
      /BusinessIdentityImage\s+logo=\{b.logo_url\}\s+photo=\{pics\?\.urls\[0\] \?\? null\}/,
    );
    expect(source("src/routes/diagnose.tsx")).toContain(
      "<BusinessIdentityImage logo={b.logo_url} photo={b.photo_url}",
    );
  });
});
