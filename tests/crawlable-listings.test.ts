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
