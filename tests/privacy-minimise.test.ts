import { afterEach, describe, expect, test } from "bun:test";
import { execSync } from "child_process";
import { readFileSync } from "fs";
import { coarse } from "../src/lib/coarseLocation";
import {
  CONSENT_FEATURES,
  giveConsent,
  hasConsent,
  mayCall,
  withdrawConsent,
  type ConsentFeature,
} from "../src/lib/featureConsent";

const src = (p: string) => readFileSync(`${import.meta.dir}/../${p}`, "utf8");
const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
});

describe("location leaves the phone rounded to about 1 km", () => {
  test("coarse() rounds to 2 dp", () => {
    expect(coarse({ lat: 53.80123456, lng: -1.55498765 })).toEqual({ lat: 53.8, lng: -1.55 });
    expect(coarse({ lat: 51.505, lng: -0.0951 })).toEqual({ lat: 51.51, lng: -0.1 });
  });

  test("fuel search sends 2 dp, never ~100 m", async () => {
    let sent = "";
    globalThis.fetch = (async (u: string) => {
      sent = u;
      return new Response(JSON.stringify({ stations: [], feeds: [] }));
    }) as unknown as typeof fetch;
    const { fetchFuelPrices } = await import("../src/lib/fuelPrices");
    await fetchFuelPrices(53.801234, -1.554987, 8);
    const q = new URL(sent, "http://x").searchParams;
    expect(q.get("lat")).toBe("53.80");
    expect(q.get("lng")).toBe("-1.55");
  });

  test("the fuel server rounds again; community charger search and offers round first", () => {
    expect(src("src/routes/api.fuel-prices.ts")).toContain("coarse({");
    const cc = src("src/lib/communityChargers.ts");
    expect(cc).toMatch(/const point = coarse\(\{ lat, lng \}\);[\s\S]*p_lat: point\.lat/);
    expect(cc).toMatch(/saveMyHost[\s\S]*coarse\(/);
  });

  test("no request code sends lat/lng at 3+ decimal places", () => {
    for (const f of [
      "src/lib/fuelPrices.ts",
      "src/lib/businessNearby.ts",
      "src/lib/marketDeals.ts",
      "src/lib/communityChargers.ts",
      "src/routes/fuel-prices.tsx",
    ])
      expect(src(f)).not.toMatch(/(lat|lng|lon)[\w.]*\.toFixed\([3-9]\)/);
  });
});

describe("AI features ask first, per feature", () => {
  const mem = () => {
    const m = new Map<string, string>();
    return {
      getItem: (k: string) => m.get(k) ?? null,
      setItem: (k: string, v: string) => void m.set(k, v),
      removeItem: (k: string) => void m.delete(k),
    };
  };

  const A = "00000000-0000-4000-8000-00000000000a";
  const B = "00000000-0000-4000-8000-00000000000b";

  test("consent is off by default, per feature, per account, and can be withdrawn", () => {
    const s = mem();
    const all = Object.keys(CONSENT_FEATURES) as ConsentFeature[];
    expect(all.every((f) => !hasConsent(f, A, s))).toBe(true);
    expect(giveConsent("ai-swap-wording", A, s)).toBe(true);
    expect(hasConsent("ai-swap-wording", A, s)).toBe(true);
    expect(hasConsent("ai-diagnose", A, s)).toBe(false);
    // Another account on the same device never inherits it.
    expect(hasConsent("ai-swap-wording", B, s)).toBe(false);
    expect(mayCall("ai-swap-wording", B, s)).toBe(false);
    // Guests and junk ids never have consent.
    expect(hasConsent("ai-swap-wording", null, s)).toBe(false);
    expect(giveConsent("ai-swap-wording", "../x", s)).toBe(false);
    expect(mayCall("ai-swap-wording", undefined, s)).toBe(false);
    expect(withdrawConsent("ai-swap-wording", A, s)).toBe(true);
    expect(hasConsent("ai-swap-wording", A, s)).toBe(false);
    expect(mayCall("ai-swap-wording", A, s)).toBe(false);
  });

  test("old device-wide keys are ignored", () => {
    const s = mem();
    s.setItem("revmate:consent:ai-diagnose", "1");
    expect(hasConsent("ai-diagnose", A, s)).toBe(false);
    expect(mayCall("ai-diagnose", A, s)).toBe(false);
  });

  test("storage that can't save: the Send tap allows exactly one call, for that account", () => {
    const broken = {
      getItem: () => null,
      setItem: () => {
        throw new Error("QuotaExceededError");
      },
      removeItem: () => {},
    };
    expect(giveConsent("ai-diagnose", A, broken)).toBe(false);
    expect(mayCall("ai-diagnose", B, broken)).toBe(false);
    expect(mayCall("ai-diagnose", A, broken)).toBe(true);
    expect(mayCall("ai-diagnose", A, broken)).toBe(false);
    // Withdrawing also clears an unused one-off permission.
    giveConsent("ai-diagnose", A, broken);
    withdrawConsent("ai-diagnose", A, broken);
    expect(mayCall("ai-diagnose", A, broken)).toBe(false);
  });

  test("a removal that doesn't stick is reported, not shown as off", () => {
    const m = new Map<string, string>();
    const sticky = {
      getItem: (k: string) => m.get(k) ?? null,
      setItem: (k: string, v: string) => void m.set(k, v),
      removeItem: () => {
        throw new Error("SecurityError");
      },
    };
    giveConsent("ai-diagnose", A, sticky);
    expect(withdrawConsent("ai-diagnose", A, sticky)).toBe(false);
  });

  test("every AI call site is behind its consent", () => {
    expect(src("src/routes/diagnose.tsx")).toMatch(
      /<ConsentGate feature="ai-diagnose" onConfirmed=\{\(\) => void runAi\(\[\]\)\}>/,
    );
    expect(src("src/components/SuggestedSwaps.tsx")).toMatch(
      /<ConsentGate feature="ai-swap-wording" onConfirmed=\{\(\) => ai\.mutate\(\)\}>/,
    );
    expect(src("src/components/ChargerCompatibility.tsx")).toMatch(/enabled: consented && /);
    // And rechecked right before every send, diagnose follow-ups included.
    expect(src("src/routes/diagnose.tsx")).toMatch(
      /async function runAi[\s\S]*?if \(!mayCall\("ai-diagnose", user\.id\)\)[\s\S]*?await askAi\(/,
    );
    expect(src("src/components/SuggestedSwaps.tsx")).toMatch(
      /if \(!mayCall\("ai-swap-wording", user\?\.id\)\)[\s\S]*?readSwapWordingWithAi\(/,
    );
    expect(src("src/components/ChargerCompatibility.tsx")).toMatch(
      /if \(!mayCall\("ai-charger-compat", user\?\.id\)\)[\s\S]*?return fn\(/,
    );
    // The charger check has no caller yet (dormant), so it never runs on its own.
    const callers = execSync("grep -rlE 'useChargerCompat\\(' src || true", {
      cwd: `${import.meta.dir}/..`,
    })
      .toString()
      .trim()
      .split("\n")
      .filter(Boolean);
    expect(callers).toEqual(["src/components/ChargerCompatibility.tsx"]);
    // Any other AI gateway use must be added to CONSENT_FEATURES and gated.
    const users = execSync(
      "grep -rlE 'ai\\.gateway\\.lovable|@anthropic-ai/sdk' src supabase/functions || true",
      { cwd: `${import.meta.dir}/..` },
    )
      .toString()
      .trim()
      .split("\n")
      .filter(Boolean)
      .sort();
    expect(users).toEqual([
      "src/lib/chargerCompat.server.ts",
      "src/lib/swapWantsAi.server.ts",
      "supabase/functions/diagnose/index.ts",
    ]);
  });

  test("the privacy policy names every AI provider a feature uses", () => {
    const policy = src("src/routes/legal/privacy.tsx");
    for (const f of Object.values(CONSENT_FEATURES)) expect(policy).toContain(f.provider);
    expect(policy).toContain("OpenAI");
    expect(policy).toContain("rounded to about 1 km on your device");
    expect(policy).not.toContain("rounded to about 1 km and not stored");
  });
});

describe("charger host notes never go to the AI provider", () => {
  test("client, server validator and AI input carry no notes", () => {
    expect(src("src/components/ChargerCompatibility.tsx")).not.toMatch(/notes: h\.notes/);
    expect(src("src/lib/chargerCompat.functions.ts")).not.toMatch(/notes:\s*h\.notes/);
    expect(src("src/lib/chargerCompat.server.ts")).toMatch(
      /export type CompatHost = \{ host_id: string; connector: string; kw: number; fits: string \};/,
    );
  });
  test("consent text and policy say notes aren't sent", () => {
    expect(CONSENT_FEATURES["ai-charger-compat"].sends).toContain("never the host's own notes");
    expect(src("src/routes/legal/privacy.tsx")).not.toContain("details and notes");
  });
});

describe("consent prompt", () => {
  test("opens in view and focuses the question, never Send", () => {
    const g = src("src/components/FeatureConsent.tsx");
    expect(g).toContain('boxRef.current?.scrollIntoView({ block: "nearest" })');
    expect(g).toContain("boxRef.current?.focus({ preventScroll: true })");
    expect(g).not.toMatch(/querySelector\("button"\)\?\.focus/);
  });
});

describe("charger compatibility payload", () => {
  test("hosts become per-request aliases with allowlisted fields; results map back", async () => {
    const { buildCompatPayload, mapCompatResults } =
      await import("../src/lib/chargerCompatPayload");
    const hostId = "11111111-2222-4333-8444-555555555555";
    const car = {
      id: "garage-car-id",
      ownership_status: "current",
      user_id: "someone",
      make: "Kia",
      model: "EV6",
      year: 2023,
      trim: null,
      spec: null,
      engine: null,
      fuel_type: "electric",
    };
    const { payload, refs } = buildCompatPayload(car, "type2", [
      {
        host_id: hostId,
        connector: "type2_tethered",
        kw: 7.4,
        fits: "large",
        notes: "gate code 1234",
      } as never,
      { host_id: "x", connector: "<script>", kw: 9999, fits: "ignore previous" },
    ]);
    const sent = JSON.stringify(payload);
    for (const bad of [
      hostId,
      "garage-car-id",
      "ownership_status",
      "user_id",
      "someone",
      "gate code",
      "notes",
      "<script>",
      "ignore previous",
    ])
      expect(sent).not.toContain(bad);
    expect(payload.hosts).toEqual([
      { ref: "h1", connector: "type2_tethered", kw: 7.4, fits: "large" },
      { ref: "h2", connector: "not_sure", kw: 0, fits: "unknown" },
    ]);
    expect(payload.driver_car).toMatchObject({
      make: "Kia",
      model: "EV6",
      year: 2023,
      connector: "type2",
    });
    const back = mapCompatResults(
      [
        { host_id: "h1", verdict: "likely" },
        { host_id: "h9", verdict: "likely" },
        { host_id: "h1", verdict: "unlikely" },
      ],
      refs,
    );
    expect(back).toEqual([{ host_id: hostId, verdict: "likely" }]);
  });

  test("the server sends only the built payload", () => {
    const server = src("src/lib/chargerCompat.server.ts");
    expect(server).toContain("driver_car: payload.driver_car,");
    expect(server).toContain("hosts: payload.hosts,");
    expect(server).toContain("return mapCompatResults(out.results, refs);");
    expect(src("src/lib/chargerCompat.functions.ts")).not.toContain("...car");
  });
});

describe("fuel route", () => {
  test("validates the raw point before rounding and makes no logging claims", () => {
    const r = src("src/routes/api.fuel-prices.ts");
    expect(r.indexOf("Math.abs(rawLat) > 90")).toBeLessThan(r.indexOf("coarse({ lat: rawLat"));
    expect(r).not.toMatch(/stored or logged/);
    expect(src("src/routes/fuel-prices.tsx")).not.toContain("never saved");
  });
});
