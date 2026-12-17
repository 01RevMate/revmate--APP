import { describe, expect, test } from "bun:test";
import {
  pickShareNudge,
  roundUpCaption,
  shareCaption,
  shareName,
  sharePriceLine,
  viewsHeadline,
} from "../src/lib/listingShare";

const audi = {
  id: "a",
  title: "Audi A5 Sline",
  type: "car",
  year: 2011,
  make: "Audi",
  model: "A5",
  mileage: 149000,
  price: 4000,
  open_to_swaps: true,
  open_to_offers: true,
  swap_wanted: "Open to swaps fr my bmw",
  created_at: "2026-12-16T09:00:00Z",
  views_count: 7,
};

describe("sharing an advert", () => {
  test("names and prices by intent", () => {
    expect(shareName(audi)).toBe("2011 Audi A5");
    expect(sharePriceLine(audi)).toBe("£4,000 or swap");
    expect(sharePriceLine({ ...audi, open_to_offers: false })).toBe("Up for swap");
    expect(sharePriceLine({ ...audi, open_to_swaps: false, price: 9500 })).toBe("£9,500");
    expect(sharePriceLine({ ...audi, price: null })).toBe("Open to offers or swaps");
    expect(shareName({ id: "x", title: "Mystery motor" })).toBe("Mystery motor");
  });

  test("caption has the car, price, wants and the link, nothing private", () => {
    const text = shareCaption(audi, "https://revmate.co.uk/marketplace/a?via=fb");
    expect(text).toContain("2011 Audi A5 up for swap");
    expect(text).toContain("£4,000 or swap · 149,000 miles");
    expect(text).toContain("Would swap for: Open to swaps fr my bmw");
    expect(text.endsWith("https://revmate.co.uk/marketplace/a?via=fb")).toBe(true);
    expect(roundUpCaption([audi], "https://revmate.co.uk/swaps?via=fb")).toContain(
      "• 2011 Audi A5: £4,000 or swap",
    );
  });

  test("views are real, and zero reads as live", () => {
    expect(viewsHeadline(audi)).toBe("Your Audi A5 has had 7 views");
    expect(viewsHeadline({ ...audi, views_count: 1 })).toBe("Your Audi A5 has had 1 view");
    expect(viewsHeadline({ ...audi, views_count: 0 })).toBe("Your Audi A5 is live");
  });

  test("the card waits a day, stops after two weeks and never repeats", () => {
    const now = new Date("2026-12-17T09:00:00Z").getTime();
    expect(pickShareNudge([audi], [], now)?.id).toBe("a");
    expect(pickShareNudge([audi], ["a"], now)).toBeNull();
    expect(pickShareNudge([{ ...audi, created_at: "2026-12-17T01:00:00Z" }], [], now)).toBeNull();
    expect(pickShareNudge([{ ...audi, created_at: "2026-11-01T01:00:00Z" }], [], now)).toBeNull();
  });
});
