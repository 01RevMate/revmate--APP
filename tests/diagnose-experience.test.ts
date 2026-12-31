import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
const page = readFileSync(new URL("../src/routes/diagnose.tsx", import.meta.url), "utf8");
const css = readFileSync(new URL("../src/routes/diagnose.css", import.meta.url), "utf8");
test("fault finder keeps vehicle choices and description behind deliberate choices", () => {
  expect(page).toContain("const [vehicleOpen, setVehicleOpen] = useState(false)");
  expect(page).toContain("aria-expanded={vehicleOpen}");
  expect(page).toContain('aria-label="Choose how to diagnose"');
  expect(page).toContain('entry === "symptoms"');
  expect(page).toContain('entry === "describe"');
  expect(page).toContain('role="progressbar"');
  expect(css).toContain("@media (prefers-reduced-motion: reduce)");
});
test("diagnosis safety warning stays independent of top AI or rules-based cause", () => {
  expect(page).toContain("worse(result.urgency, ai?.causes[0]?.urgency ?? null)");
  expect(page).toContain("dangers.length ? dangers : [d.body]");
  expect(page).not.toContain("firstCheck={causes[0]?.check");
  expect(page).toContain("This guide cannot confirm that the car is safe to drive");
});
