import { describe, expect, test } from "bun:test";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { CrawlableListings, listingItemList } from "../src/components/CrawlableListings";

const rows = [
  {
    id: "a1",
    title: "2012 BMW 320d",
    price: 4500,
    open_to_swaps: false,
    type: "car",
    mileage: 98000,
    photo: null,
  },
  {
    id: "b2",
    title: "VW Scirocco",
    price: null,
    open_to_swaps: true,
    type: "car",
    mileage: null,
    photo: null,
  },
];

describe("crawlable Buy & Sell links", () => {
  test("server HTML has plain advert links", () => {
    const html = renderToString(createElement(CrawlableListings, { listings: rows }));
    expect(html).toContain('href="/marketplace/a1"');
    expect(html).toContain("£4,500");
    expect(html).toContain("98,000 miles");
    expect(html).toContain("Open to swaps");
  });
  test("nothing when there are no adverts", () => {
    expect(renderToString(createElement(CrawlableListings, { listings: null }))).toBe("");
    expect(listingItemList([], "x")).toEqual([]);
  });
  test("ItemList points at each advert", () => {
    const [list] = listingItemList(rows, "Cars") as [{ itemListElement: { url: string }[] }];
    expect(list.itemListElement.map((e) => e.url.endsWith("/marketplace/b2"))).toEqual([
      false,
      true,
    ]);
  });
});

import { CrawlableListing } from "../src/components/CrawlableListings";
describe("advert text for AI and search readers", () => {
  test("title, price, facts and description in plain HTML", () => {
    const html = renderToString(
      createElement(CrawlableListing, {
        listing: {
          id: "x",
          title: "2012 VW Scirocco GT",
          description: "Full history, new clutch.",
          headline: null,
          price: 5200,
          open_to_swaps: true,
          open_to_offers: null,
          swap_wanted: "BMW 3 Series",
          year: 2012,
          make: "Volkswagen",
          model: "Scirocco",
          photos: [],
          type: "car",
          mileage: 88000,
          created_at: "2026-12-01",
          location_area: null,
          seller: "driver",
          car: null,
        },
      }),
    );
    expect(html).toContain("<h1>2012 VW Scirocco GT</h1>");
    expect(html).toContain("£5,200 or swap");
    expect(html).toContain("88,000 miles");
    expect(html).toContain("Would swap for: BMW 3 Series");
    expect(html).toContain("Full history, new clutch.");
  });
  test("nothing for a missing advert", () => {
    expect(renderToString(createElement(CrawlableListing, { listing: null }))).toBe("");
  });
});
