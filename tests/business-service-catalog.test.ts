import { describe, test, expect } from "bun:test";
import {
  BUSINESS_SERVICES,
  matchingDeclaredServices,
  normaliseService,
  parseBusinessServices,
  serviceCategories,
  suggestServices,
} from "../src/lib/businessServiceCatalog";
import { faultCategories, pickFaultBusinesses } from "../src/lib/faultBusinesses";
import type { SearchResult } from "../src/lib/businessDiscovery";
import { readFileSync } from "node:fs";
const biz = (over: Partial<SearchResult>) =>
  ({
    id: "one",
    name: "Fixture business",
    category: "tuning",
    description: "",
    services: [],
    serves_nationwide: false,
    coverage: "based_here",
    trust_level: "new",
    promoted: false,
    ...over,
  }) as SearchResult;
describe("business services", () => {
  test("select and retain several independently, including custom labels", () => {
    expect(parseBusinessServices("BMW coding, Diagnostics, diagnostics, My own service")).toEqual([
      "BMW coding",
      "Diagnostics",
      "My own service",
    ]);
    expect(suggestServices("tuning", "carplay")).toContain("CarPlay & Android Auto retrofits");
  });
  test("secondary categories use exact approved service labels, not negation or arbitrary description", () => {
    expect(serviceCategories([" BMW  coding ", "Diagnostics", "Remapping"])).toEqual([
      "auto_electrician",
      "diagnostics",
      "tuning",
    ]);
    expect(serviceCategories(["No diagnostics", "Not a garage"])).toEqual([]);
    expect(
      matchingDeclaredServices(
        ["BMW coding", "CarPlay retrofit", "Remapping"],
        ["auto_electrician", "car_audio"],
        "software",
      ),
    ).toEqual(["BMW coding", "CarPlay retrofit"]);
  });
  test("secondary coding business can match infotainment faults only when it covers area", () => {
    const cats = faultCategories("software", "petrol", false);
    const options = { categories: cats, system: "software", hasArea: true };
    const rows = [
      biz({ id: "local", services: ["BMW coding", "CarPlay retrofit"] }),
      biz({ id: "far", services: ["Coding"], coverage: null }),
      biz({ id: "unknown", services: ["Remapping"] }),
      biz({ id: "unsafe", trust_level: "caution", services: ["Coding"] }),
      biz({ id: "check", services: ["Coding"], coverage: "check" }),
    ];
    const result = pickFaultBusinesses(rows, options);
    expect(result.map((b) => b.id)).toEqual(["local"]);
    expect(result[0]?.matchedServices).toEqual(["BMW coding", "CarPlay retrofit"]);
  });
  test("secondary unrelated mechanical service cannot recommend a tuning business for a different fault", () => {
    expect(
      pickFaultBusinesses([biz({ services: ["Brakes"] })], {
        categories: faultCategories("engine", "petrol", false),
        system: "engine",
        hasArea: true,
      }),
    ).toEqual([]);
  });
  test("EV-specific matching does not infer high voltage competence from generic diagnostics", () => {
    const cats = faultCategories("electrical", "electric", false);
    const result = pickFaultBusinesses(
      [
        biz({ id: "normal", services: ["Diagnostics"] }),
        biz({ id: "ev", services: ["High-voltage EV diagnostics"] }),
      ],
      { categories: cats, system: "electrical", hasArea: true },
    );
    expect(result.map((b) => b.id)).toEqual(["ev"]);
  });
  test("promoted flag cannot boost a fault match ahead of better declared evidence", () => {
    const cats = faultCategories("software", "petrol", false);
    const result = pickFaultBusinesses(
      [
        biz({ id: "promoted", category: "auto_electrician", promoted: true }),
        biz({ id: "match", services: ["Coding"] }),
      ],
      { categories: cats, system: "software", hasArea: true },
    );
    expect(result.map((b) => b.id)).toEqual(["match", "promoted"]);
  });
  test("SQL and client aliases are identical", () => {
    const sql = readFileSync(
      new URL("../drizzle/migrations/0118_business_multiservice.sql", import.meta.url),
      "utf8",
    );
    const script = readFileSync(
      new URL("../sql-to-run/applied/72_business_multiservice.sql", import.meta.url),
      "utf8",
    );
    for (const entry of BUSINESS_SERVICES)
      for (const name of [entry.label, ...entry.aliases])
        for (const category of entry.categories) {
          const tuple = `('${normaliseService(name).replaceAll("'", "''")}', '${category}')`;
          expect(sql).toContain(tuple);
          expect(script).toContain(tuple);
        }
  });
});
