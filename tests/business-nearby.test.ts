import { describe, expect, it } from "bun:test";
import { findBusinessSearchDistrict } from "../src/lib/businessNearby";

const syntheticPoint = { lat: 54.972418, lng: -1.614321 };

describe("optional business directory area lookup", () => {
  it("transmits only rounded coordinates without credentials or a referrer", async () => {
    const lookup = (async (input: URL | string, init?: RequestInit) => {
      const url = new URL(input);
      expect(url.href).toBe("https://api.postcodes.io/outcodes?lat=54.97&lon=-1.61&limit=1");
      expect(init?.credentials).toBe("omit");
      expect(init?.referrerPolicy).toBe("no-referrer");
      expect(init?.cache).toBe("no-store");
      return Response.json({ result: [{ outcode: "NE1", postcode: "NE1 4FA" }] });
    }) as typeof fetch;
    expect(await findBusinessSearchDistrict(syntheticPoint, lookup)).toBe("NE1");
  });

  it("rejects invalid coordinates before making a request", async () => {
    const lookup = (async () => {
      throw new Error("Unexpected network request");
    }) as typeof fetch;
    await expect(findBusinessSearchDistrict({ lat: 200, lng: 0 }, lookup)).rejects.toThrow(
      "Invalid location",
    );
  });

  it("rejects unavailable areas and never returns a full postcode", async () => {
    const lookup = (async () =>
      Response.json({ result: [{ outcode: "NE1 4FA" }] })) as typeof fetch;
    await expect(findBusinessSearchDistrict(syntheticPoint, lookup)).rejects.toThrow(
      "No UK postcode district found",
    );
    const none = (async () => Response.json({ result: [] })) as typeof fetch;
    await expect(findBusinessSearchDistrict(syntheticPoint, none)).rejects.toThrow(
      "No UK postcode district found",
    );
    const failure = (async () => new Response(null, { status: 503 })) as typeof fetch;
    await expect(findBusinessSearchDistrict(syntheticPoint, failure)).rejects.toThrow(
      "Area lookup failed",
    );
  });

  it("cancels the rough area lookup when the user switches to manual search", async () => {
    const controller = new AbortController();
    const lookup = (async (_input: string, init?: RequestInit) => {
      await new Promise<void>((_resolve, reject) => {
        init?.signal?.addEventListener("abort", () => reject(new Error("Lookup cancelled")));
      });
      return Response.json({ result: [] });
    }) as typeof fetch;
    const result = findBusinessSearchDistrict(syntheticPoint, lookup, controller.signal);
    controller.abort();
    await expect(result).rejects.toThrow("Lookup cancelled");
  });
});

describe("business-directory device permission", () => {
  it("asks for a new low-accuracy fix only when called, without caching it", async () => {
    const { getApproximateLocation } = await import("../src/lib/geolocation");
    const options: PositionOptions[] = [];
    await withSyntheticBrowser(
      {
        getCurrentPosition: (success, _error, opts) => {
          options.push(opts!);
          success({
            timestamp: 0,
            coords: { latitude: syntheticPoint.lat, longitude: syntheticPoint.lng },
          } as GeolocationPosition);
        },
      },
      async () => {
        expect(options).toHaveLength(0);
        expect(await getApproximateLocation()).toEqual(syntheticPoint);
        expect(await getApproximateLocation()).toEqual(syntheticPoint);
        expect(options).toEqual([
          { enableHighAccuracy: false, timeout: 8000, maximumAge: 0 },
          { enableHighAccuracy: false, timeout: 8000, maximumAge: 0 },
        ]);
      },
    );
  });

  it("doesn't retry a denial or send the user into a dead end", async () => {
    const { getApproximateLocation } = await import("../src/lib/geolocation");
    let requests = 0;
    await withSyntheticBrowser(
      {
        getCurrentPosition: (_success, error) => {
          requests++;
          error?.({ code: 1 } as GeolocationPositionError);
        },
      },
      async () => {
        await expect(getApproximateLocation()).rejects.toMatchObject({
          kind: "denied",
          help: expect.stringContaining("postcode or town"),
        });
        expect(requests).toBe(1);
      },
    );
  });
});

async function withSyntheticBrowser(
  geolocation: Pick<Geolocation, "getCurrentPosition">,
  run: () => Promise<void>,
) {
  const windowDescriptor = Object.getOwnPropertyDescriptor(globalThis, "window");
  const navigatorDescriptor = Object.getOwnPropertyDescriptor(globalThis, "navigator");
  const frame = {};
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: { isSecureContext: true, self: frame, top: frame },
  });
  Object.defineProperty(globalThis, "navigator", {
    configurable: true,
    value: { geolocation, userAgent: "Synthetic test browser" },
  });
  try {
    await run();
  } finally {
    if (windowDescriptor) Object.defineProperty(globalThis, "window", windowDescriptor);
    else Reflect.deleteProperty(globalThis, "window");
    if (navigatorDescriptor) Object.defineProperty(globalThis, "navigator", navigatorDescriptor);
    else Reflect.deleteProperty(globalThis, "navigator");
  }
}
