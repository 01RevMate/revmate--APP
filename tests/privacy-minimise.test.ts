import { afterEach, describe, expect, test } from "bun:test";
import { execSync } from "child_process";
import { readFileSync } from "fs";
import { coarse } from "../src/lib/coarseLocation";
import {
  CONSENT_FEATURES,
  giveConsent,
  hasConsent,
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

  test("consent is off by default, per feature, and can be withdrawn", () => {
    const s = mem();
    const all = Object.keys(CONSENT_FEATURES) as ConsentFeature[];
    expect(all.every((f) => !hasConsent(f, s))).toBe(true);
    giveConsent("ai-swap-wording", s);
    expect(hasConsent("ai-swap-wording", s)).toBe(true);
    expect(hasConsent("ai-diagnose", s)).toBe(false);
    expect(hasConsent("ai-charger-compat", s)).toBe(false);
    withdrawConsent("ai-swap-wording", s);
    expect(hasConsent("ai-swap-wording", s)).toBe(false);
    expect(hasConsent("ai-diagnose", null)).toBe(false);
  });

  test("every AI call site is behind its consent", () => {
    expect(src("src/routes/diagnose.tsx")).toMatch(
      /<ConsentGate feature="ai-diagnose" onConfirmed=\{\(\) => void runAi\(\[\]\)\}>/,
    );
    expect(src("src/components/SuggestedSwaps.tsx")).toMatch(
      /<ConsentGate feature="ai-swap-wording" onConfirmed=\{\(\) => ai\.mutate\(\)\}>/,
    );
    expect(src("src/components/ChargerCompatibility.tsx")).toMatch(/enabled: consented && /);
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
