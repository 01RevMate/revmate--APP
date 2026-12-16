import { describe, expect, it } from "bun:test";
import { isPublicPath } from "../src/lib/publicPaths";

describe("app-wide search browsing", () => {
  it("allows advert browsing without opening edit, messages or agreements", () => {
    expect(isPublicPath("/marketplace")).toBe(true);
    expect(isPublicPath("/marketplace/d3fbf488-5593-4c19-9e38-ffb02622c1a6")).toBe(true);
    expect(isPublicPath("/marketplace/d3fbf488-5593-4c19-9e38-ffb02622c1a6/edit")).toBe(false);
    expect(isPublicPath("/messages/Jorderz")).toBe(false);
    expect(isPublicPath("/deals/private-agreement")).toBe(false);
  });
  it("allows swap browsing but keeps proposals and posting private", () => {
    expect(isPublicPath("/swaps")).toBe(true);
    expect(isPublicPath("/swaps/")).toBe(true);
    expect(isPublicPath("/deals")).toBe(false);
    expect(isPublicPath("/sell")).toBe(false);
  });
  it("allows public search without opening member-only destinations", () => {
    expect(isPublicPath("/search")).toBe(true);
    expect(isPublicPath("/search/")).toBe(true);
    expect(isPublicPath("/groups/private-club")).toBe(false);
    expect(isPublicPath("/tags/private-tag")).toBe(false);
    expect(isPublicPath("/messages")).toBe(false);
    expect(isPublicPath("/settings")).toBe(false);
  });
});

describe("Lendawatt public access", () => {
  it("allows the explanation before joining", () => {
    expect(isPublicPath("/ev-chargers/community")).toBe(true);
    expect(isPublicPath("/ev-chargers/community/")).toBe(true);
  });
  it("does not open private nested charger pages", () => {
    for (const path of ["/ev-chargers/community/requests", "/ev-chargers/community/hosting", "/ev-chargers/community/address"]) {
      expect(isPublicPath(path)).toBe(false);
    }
  });
});

describe("legacy Shopify product links", () => {
  it("stays public so the redirect reaches the storefront", () => {
    expect(isPublicPath("/products/audi-rs6-split-the-bill-hoodie.json")).toBe(true);
    expect(isPublicPath("/products/mini-original-troublemakers-hoodie-revmate-edition")).toBe(true);
  });
});

describe("sell your car free link", () => {
  it("opens for visitors while the sell form stays members-only", () => {
    expect(isPublicPath("/sell-free")).toBe(true);
    expect(isPublicPath("/swap-free")).toBe(true);
    expect(isPublicPath("/sell")).toBe(false);
  });
});
