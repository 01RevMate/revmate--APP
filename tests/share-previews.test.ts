import { describe, expect, test } from "bun:test";
import { existsSync } from "node:fs";
import { PROMO_LINKS, promoUrl } from "@/lib/promoKit";
import { CAMPAIGNS, campaignImage } from "@/lib/campaigns";

const inPublic = (p: string) => existsSync(`public${p}`);

describe("every promotion link has its own preview card", () => {
  test("Promote quick links point at a card that exists", () => {
    for (const link of PROMO_LINKS) expect(inPublic(link.image)).toBe(true);
  });
  test("every /go campaign has a card, and unknown ones get the app card", () => {
    for (const c of CAMPAIGNS) expect(inPublic(campaignImage(c.slug))).toBe(true);
    expect(campaignImage("tiktok")).toBe("/og-app.png");
  });
  test("links carry the channel code once and keep filters", () => {
    expect(promoUrl("/marketplace?type=car&swaps=true", "facebook")).toBe(
      "https://revmate.co.uk/marketplace?type=car&swaps=true&via=fb",
    );
    expect(promoUrl("/swap-free", "tiktok")).toBe("https://revmate.co.uk/swap-free?via=tt");
  });
});
