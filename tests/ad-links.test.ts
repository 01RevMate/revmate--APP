import { describe, expect, test } from "bun:test";
import { linkCampaign, withoutTracking } from "../src/lib/campaignLabel";
import { parseMarketSearch } from "../src/lib/marketSearch";
import { isSaleCapable } from "../src/lib/dealIntent";
import { safeRedirect } from "../src/lib/authRedirect";
import { AD_DESTINATIONS, adLink, promoUrl } from "../src/lib/promoKit";

const label = (href: string) => {
  const u = new URL(href, "https://revmate.co.uk");
  return linkCampaign(u.pathname, u.searchParams);
};

describe("ad links", () => {
  test("tags keep the listing filters", () => {
    expect(promoUrl("/marketplace?type=car&swaps=true", "tiktok")).toBe(
      "https://revmate.co.uk/marketplace?type=car&swaps=true&via=tt",
    );
    expect(promoUrl("/marketplace?type=car&sale=true", "instagram")).toBe(
      "https://revmate.co.uk/marketplace?type=car&sale=true&via=ig",
    );
    expect(promoUrl("/sell-free", "tiktok")).toBe("https://revmate.co.uk/sell-free?via=tt");
  });

  test("browse, create and advert links report under different names", () => {
    expect(label("/marketplace?type=car&swaps=true&via=tt")).toBe("browse-swaps");
    expect(label("/marketplace?type=car&sale=true&via=ig")).toBe("browse-sale");
    expect(label("/marketplace/abc-123?via=tt")).toBe("advert");
    expect(label("/marketplace?via=tt")).toBe("marketplace");
    expect(label("/sell-free?via=tt")).toBe("sell-free");
    expect(label("/swap-free?via=ig")).toBe("swap-free");
    expect(label("/?via=ig")).toBe("home");
  });

  test("the URL filters survive a refresh", () => {
    expect(parseMarketSearch({ type: "car", sale: "true", via: "tt" })).toEqual({
      type: "car",
      sale: true,
    });
    expect(parseMarketSearch({ type: "car", swaps: "true" })).toEqual({ type: "car", swaps: true });
    expect(parseMarketSearch({ sale: "true", swaps: "true" })).toEqual({
      type: "car",
      swaps: true,
    });
    expect(parseMarketSearch({ sale: "yes" })).toEqual({});
  });

  test("For sale means cars you can pay cash for", () => {
    const car = (o: object) => ({ type: "car", ...o });
    expect(isSaleCapable(car({ open_to_swaps: false, price: 5000 }))).toBe(true);
    expect(isSaleCapable(car({ open_to_swaps: true, open_to_offers: true, price: 5000 }))).toBe(
      true,
    );
    expect(isSaleCapable(car({ open_to_swaps: true, open_to_offers: false, price: 5000 }))).toBe(
      false,
    );
    expect(isSaleCapable(car({ open_to_swaps: true, open_to_offers: true, price: null }))).toBe(
      false,
    );
    expect(isSaleCapable({ type: "part", open_to_swaps: false, price: 50 })).toBe(false);
  });

  test("sign-in returns to the same advert without the tracking tags", () => {
    expect(safeRedirect("/marketplace/abc?via=tt")).toBe("/marketplace/abc");
    expect(safeRedirect("/marketplace?type=car&sale=true&via=ig&utm_source=x")).toBe(
      "/marketplace?type=car&sale=true",
    );
    expect(withoutTracking("/sell?swap=true")).toBe("/sell?swap=true");
    expect(safeRedirect("https://evil.test")).toBeUndefined();
  });

  test("every ad link, for both platforms", () => {
    const links = Object.fromEntries(
      AD_DESTINATIONS.flatMap((d) =>
        (["tiktok", "instagram"] as const).map((p) => [`${d.id}/${p}`, adLink(d, p)]),
      ),
    );
    expect(links).toEqual({
      "browse-swaps/tiktok": "https://revmate.co.uk/marketplace?type=car&swaps=true&via=tt",
      "browse-swaps/instagram": "https://revmate.co.uk/marketplace?type=car&swaps=true&via=ig",
      "browse-sale/tiktok": "https://revmate.co.uk/marketplace?type=car&sale=true&via=tt",
      "browse-sale/instagram": "https://revmate.co.uk/marketplace?type=car&sale=true&via=ig",
      "browse-breaking/tiktok": "https://revmate.co.uk/marketplace?type=car&breaking=true&via=tt",
      "browse-breaking/instagram": "https://revmate.co.uk/marketplace?type=car&breaking=true&via=ig",
      "one-car/tiktok": null,
      "one-car/instagram": null,
      "sell-free/tiktok": "https://revmate.co.uk/sell-free?via=tt",
      "sell-free/instagram": "https://revmate.co.uk/sell-free?via=ig",
      "swap-free/tiktok": "https://revmate.co.uk/swap-free?via=tt",
      "swap-free/instagram": "https://revmate.co.uk/swap-free?via=ig",
      "breaking/tiktok": "https://revmate.co.uk/go/breaking?via=tt",
      "breaking/instagram": "https://revmate.co.uk/go/breaking?via=ig",
      "tech/tiktok": "https://revmate.co.uk/tech?via=tt",
      "tech/instagram": "https://revmate.co.uk/tech?via=ig",
      "tech-costs/tiktok": "https://revmate.co.uk/tech?tool=running-costs&via=tt",
      "tech-costs/instagram": "https://revmate.co.uk/tech?tool=running-costs&via=ig",
      "tech-build/tiktok": "https://revmate.co.uk/tech?tool=build-planner&via=tt",
      "tech-build/instagram": "https://revmate.co.uk/tech?tool=build-planner&via=ig",
      "bio/tiktok": "https://revmate.co.uk/go/tiktok",
      "bio/instagram": "https://revmate.co.uk?via=ig",
    });
  });
});
