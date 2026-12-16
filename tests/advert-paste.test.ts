import { describe, expect, it } from "bun:test";
import {
  findFuel,
  findMileage,
  findPrice,
  findTransmission,
  parsePastedAdvert,
  stripContacts,
} from "../src/lib/advertPaste";

describe("pasting an advert from elsewhere", () => {
  it("reads common UK price styles", () => {
    expect(findPrice("Golf GTI £12,500 ono")).toBe(12500);
    expect(findPrice("asking £12.5k")).toBe(12500);
    expect(findPrice("Price: 4500")).toBe(4500);
    expect(findPrice("4,200 ovno, no time wasters")).toBe(4200);
    expect(findPrice("no price here")).toBeNull();
  });
  it("doesn't mistake road tax for the price", () => {
    expect(findPrice("£180 road tax, selling for £6,000")).toBe(6000);
  });
  it("reads mileage", () => {
    expect(findMileage("85k miles, FSH")).toBe(85000);
    expect(findMileage("Mileage: 102,300")).toBe(102300);
    expect(findMileage("72,000 miles")).toBe(72000);
    expect(findMileage("lovely car")).toBeNull();
  });
  it("spots fuel and gearbox without being fooled by extras", () => {
    expect(findFuel("2.0 TDI")).toBe("diesel");
    expect(findFuel("electric windows, petrol")).toBe("petrol");
    expect(findFuel("plug-in hybrid")).toBe("plug_in_hybrid");
    expect(findTransmission("DSG gearbox")).toBe("dct");
    expect(findTransmission("6 speed manual")).toBe("manual");
    expect(findTransmission("auto lights and wipers")).toBeNull();
  });
  it("takes out phone numbers and emails", () => {
    const r = stripContacts("Call 07700 900123 or email me@example.com\nCheers");
    expect(r.removed).toBe(2);
    expect(r.text).not.toContain("07700");
    expect(r.text).not.toContain("@");
    expect(r.text).toContain("Cheers");
  });
  it("builds a full fill from one advert", () => {
    const ad = parsePastedAdvert(
      "2015 Ford Fiesta ST-2 for sale\n£7,250 ono\n68k miles, petrol, manual\nText 07700900123",
    );
    expect(ad.headline).toBe("2015 Ford Fiesta ST-2 for sale");
    expect(ad.price).toBe(7250);
    expect(ad.mileage).toBe(68000);
    expect(ad.fuel_type).toBe("petrol");
    expect(ad.transmission).toBe("manual");
    expect(ad.removedContacts).toBe(1);
    expect(ad.description).not.toContain("07700");
  });
  it("keeps headlines short", () => {
    expect(parsePastedAdvert("a".repeat(200)).headline!.length).toBeLessThanOrEqual(80);
  });
});

describe("tidying after contacts are removed", () => {
  it("drops lines left with only a call-to-action", () => {
    const r = stripContacts("Lovely car\nCall or text 07700 900123\nTwo keys");
    expect(r.text).toBe("Lovely car\nTwo keys");
  });
  it("keeps normal lines that mention calling", () => {
    expect(stripContacts("Call me if you have questions").text).toBe(
      "Call me if you have questions",
    );
  });
});
