import { describe, expect, it } from "bun:test";
import { dealIntent, intentFields, intentHeadline, intentPriceLabel, wantsLine } from "../src/lib/dealIntent";
import { fillPost, PROMO_LINKS, PROMO_POSTS, promoUrl } from "../src/lib/promoKit";
import { pathCampaign, VIA_SOURCES } from "../src/lib/attribution";

describe("what a car advert is for", () => {
  it("reads existing adverts without any new column", () => {
    expect(dealIntent({ type: "car", open_to_swaps: false, price: 5000 })).toBe("sale");
    expect(dealIntent({ type: "car", open_to_swaps: true, open_to_offers: true, price: 5000 })).toBe("sale_or_swap");
    expect(dealIntent({ type: "car", open_to_swaps: true, open_to_offers: true, price: null })).toBe("looking");
    expect(dealIntent({ type: "car", open_to_swaps: true, open_to_offers: false, price: 4000 })).toBe("swap");
    expect(dealIntent({ type: "car", open_to_swaps: true, open_to_offers: false, price: null })).toBe("swap");
    expect(dealIntent({ type: "part", open_to_swaps: true })).toBe("sale");
  });
  it("saves each choice so it reads back the same", () => {
    for (const intent of ["sale_or_swap", "swap", "looking"] as const) {
      const f = intentFields(intent);
      const price = f.keepPrice ? 5000 : null;
      expect(dealIntent({ type: "car", open_to_swaps: f.open_to_swaps, open_to_offers: f.open_to_offers, price })).toBe(intent);
    }
    const sale = intentFields("sale");
    expect(dealIntent({ type: "car", open_to_swaps: sale.open_to_swaps, open_to_offers: true, price: 1 })).toBe("sale");
  });
  it("never shows a swap with no price as free", () => {
    expect(intentPriceLabel("swap", null)).toBe("Up for swap");
    expect(intentPriceLabel("swap", 4000)).toBe("£4,000 guide");
    expect(intentPriceLabel("looking", null)).toBe("Offers or swaps");
    expect(intentPriceLabel("sale_or_swap", 7250)).toBe("£7,250");
    expect(intentPriceLabel("sale", null)).toBe("POA");
  });
  it("hides the placeholder wish", () => {
    expect(wantsLine("Open to ideas — show me what you’d swap.")).toBeNull();
    expect(wantsLine(" Golf R ")).toBe("Golf R");
  });
});

describe("promote kit", () => {
  it("tags links with where they were shared", () => {
    expect(promoUrl("/sell-free", "facebook")).toBe("https://revmate.co.uk/sell-free?via=fb");
    expect(promoUrl("/", "whatsapp")).toBe("https://revmate.co.uk?via=wa");
    for (const code of ["fb", "wa", "ig", "tt", "qr", "x"]) expect(VIA_SOURCES[code]).toBeTruthy();
    expect(pathCampaign("/sell-free")).toBe("sell-free");
    expect(pathCampaign("/")).toBe("home");
  });
  it("fills every preset with a real link", () => {
    for (const post of PROMO_POSTS) {
      expect(PROMO_LINKS.some((l) => l.id === post.linkId)).toBe(true);
      const text = fillPost(post, "whatsapp");
      expect(text).not.toContain("{link}");
      expect(text).toMatch(/[?&]via=wa\b/);
    }
  });
});

describe("advert page headline", () => {
  it("says it in plain English", () => {
    expect(intentHeadline("swap", null, "Golf R")).toEqual({ big: "Up for swap", sub: "Wants Golf R" });
    expect(intentHeadline("swap", 6500, null)).toEqual({ big: "Up for swap", sub: "Open to any car · worth about £6,500" });
    expect(intentHeadline("sale_or_swap", 9500, "a 4x4")).toEqual({ big: "£9,500", sub: "Or swap for a 4x4" });
    expect(intentHeadline("looking", null, "Open to ideas — show me what you’d swap.")).toEqual({ big: "Open to offers", sub: "Cash or a swap" });
  });
});
