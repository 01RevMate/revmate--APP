import { describe, expect, it } from "bun:test";
import { parsePartsList, partsTotals } from "../src/lib/breaking";

const FB = `BIG BULD S3 BREAKING
Engien fully forged
83m pistons
Bartek highboost rods
A.R.P head an mainbolts
£5000

Dq250 63k serviced mk7 R clutch packs stg2
£2500

Ksports brakes 8pot
£850

Revo wheels 18" with new ps4 Tyers
 £1000

Venom450 turbo
£1150

Forged kit JE piston an bartekrods(brand new)
£1,400`;

describe("Breaking parts list", () => {
  it("reads a Facebook breaking list", () => {
    const { title, parts } = parsePartsList(FB);
    expect(title).toBe("BIG BULD S3 BREAKING");
    expect(parts.length).toBe(6);
    expect(parts[0]).toEqual({
      name: "Engien fully forged",
      details: "83m pistons, Bartek highboost rods, A.R.P head an mainbolts",
      price: 5000,
    });
    expect(parts[3]!.name).toBe('Revo wheels 18" with new ps4 Tyers');
    expect(parts[3]!.price).toBe(1000);
    expect(parts[5]!.price).toBe(1400);
  });
  it("reads one part per line", () => {
    const { parts } = parsePartsList("Turbo £1150\nRad - £200\nCatch can £150 ono");
    expect(parts.map((p) => [p.name, p.price])).toEqual([
      ["Turbo", 1150],
      ["Rad", 200],
      ["Catch can", 150],
    ]);
  });
  it("keeps parts with no price", () => {
    expect(parsePartsList("Bonnet\n\nDoors £100 each").parts).toEqual([
      { name: "Bonnet", details: null, price: null },
      { name: "Doors (each)", details: null, price: 100 },
    ]);
  });
  it("adds up the tracker", () => {
    const t = partsTotals([
      { price: 100, status: "sold" },
      { price: 50, status: "available" },
      { price: 200, status: "reserved" },
    ]);
    expect(t).toMatchObject({
      total: 3,
      sold: 1,
      left: 2,
      soldValue: 100,
      leftValue: 250,
      from: 50,
    });
  });
});
