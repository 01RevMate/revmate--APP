import { describe, expect, it } from "bun:test";
import { getCurrentArea } from "../src/lib/locationArea";

describe("current location to private area", () => {
  it("returns only the postcode-district fix after an explicit location request", async () => {
    const calls: string[] = [];
    const area = await getCurrentArea(
      async () => {
        calls.push("locate");
        return { lat: 54.073421, lng: -2.863219 };
      },
      async (position) => {
        calls.push("district");
        expect(position).toEqual({ lat: 54.073421, lng: -2.863219 });
        return "LA3";
      },
      async (district) => {
        calls.push("lookup");
        expect(district).toBe("LA3");
        return { district: "LA3", lat: 54.07, lng: -2.86, town: "Morecambe" };
      },
    );

    expect(area).toEqual({ district: "LA3", lat: 54.07, lng: -2.86, town: "Morecambe" });
    expect(calls).toEqual(["locate", "district", "lookup"]);
  });

  it("does not look up or save an area when location permission fails", async () => {
    let lookedUp = false;
    await expect(
      getCurrentArea(
        async () => {
          throw { kind: "denied", title: "RevMate can't see your location", help: "Allow location or enter a postcode." };
        },
        async () => {
          lookedUp = true;
          return "LA3";
        },
      ),
    ).rejects.toMatchObject({ kind: "denied" });
    expect(lookedUp).toBe(false);
  });
});
