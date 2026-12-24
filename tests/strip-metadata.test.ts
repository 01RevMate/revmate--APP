import { describe, expect, test } from "bun:test";
import { readFileSync } from "fs";
import {
  cleanMediaFile,
  IMAGE_KINDS,
  MetadataError,
  sniff,
  tiffOrientation,
  VIDEO_KINDS,
} from "../src/lib/stripMetadata";

// Synthetic files made for this test (fake camera "FakeCam", serial
// "SERIAL123", made-up GPS 51°30'N 0°7'W). No real photo or person.
const dir = `${import.meta.dir}/fixtures/metadata`;
const load = (name: string, type: string) =>
  new File([readFileSync(`${dir}/${name}`)], name, { type });
const bytesOf = async (f: Blob) => new Uint8Array(await f.arrayBuffer());
const has = (b: Uint8Array, s: string) => Buffer.from(b).includes(Buffer.from(s, "latin1"));
const LEAKS = [
  "FakeCam",
  "SERIAL123",
  "Model X",
  "GPSLatitude",
  "xmpmeta",
  "51.50",
  "+51.5012",
  "secret",
  "home",
];

/** The Orientation tag left in a cleaned JPEG (1 if none). */
function jpegOrientation(b: Uint8Array) {
  const i = Buffer.from(b).indexOf(Buffer.from("Exif\0\0", "latin1"));
  return i < 0 ? 1 : tiffOrientation(b.subarray(i + 6));
}

describe("hidden details are removed from new uploads", () => {
  const images: [string, string, number][] = [
    ["gps.jpg", "image/jpeg", 6],
    ["gps-upright.jpg", "image/jpeg", 1],
    ["gps-progressive.jpg", "image/jpeg", 8],
    ["gps.png", "image/png", 3],
    ["gps.webp", "image/webp", 6],
    ["gps-lossless.webp", "image/webp", 1],
    ["gps.gif", "image/gif", 1],
  ];
  for (const [name, type, orientation] of images) {
    test(`${name}: no location or camera details, same type`, async () => {
      const before = await bytesOf(load(name, type));
      expect(LEAKS.some((s) => has(before, s))).toBe(true); // the fixture really is tagged
      const out = await cleanMediaFile(load(name, type), IMAGE_KINDS);
      const after = await bytesOf(out);
      for (const s of LEAKS) expect(has(after, s)).toBe(false);
      expect(out.type).toBe(type);
      expect(sniff(after)).toBe(sniff(before));
      if (type === "image/jpeg") expect(jpegOrientation(after)).toBe(orientation);
    });
  }

  test("JPEG picture data is copied byte for byte (no re-compression)", async () => {
    const before = await bytesOf(load("gps.jpg", "image/jpeg"));
    const after = await bytesOf(await cleanMediaFile(load("gps.jpg", "image/jpeg"), IMAGE_KINDS));
    const sos = (b: Uint8Array) =>
      Buffer.from(b).subarray(Buffer.from(b).indexOf(Buffer.from([0xff, 0xda])));
    expect(sos(after).equals(sos(before))).toBe(true);
    expect(has(after, "ICC_PROFILE")).toBe(true); // colours kept
  });

  for (const [name, type] of [
    ["gps.mp4", "video/mp4"],
    ["gps.mov", "video/quicktime"],
    ["gps-track.mp4", "video/mp4"], // dashcam/GoPro-style GPS data track
  ] as const) {
    test(`${name}: filming location removed, file layout unchanged`, async () => {
      const before = await bytesOf(load(name, type));
      expect(has(before, "+51.5012")).toBe(true);
      const out = await cleanMediaFile(load(name, type), VIDEO_KINDS);
      const after = await bytesOf(out);
      expect(has(after, "+51.5012")).toBe(false);
      expect(has(after, "gpmd")).toBe(false);
      expect(after.length).toBe(before.length);
      expect(out.type).toBe(type);
      expect(has(after, "mdat")).toBe(true);
    });
  }

  test("extra images and trailers after a JPEG's end are dropped", async () => {
    const before = await bytesOf(load("gps-trailer.jpg", "image/jpeg"));
    expect(has(before, "SEFT")).toBe(true);
    const after = await bytesOf(
      await cleanMediaFile(load("gps-trailer.jpg", "image/jpeg"), IMAGE_KINDS),
    );
    for (const s of [...LEAKS, "SEFT"]) expect(has(after, s)).toBe(false);
    expect(after[after.length - 2]).toBe(0xff);
    expect(after[after.length - 1]).toBe(0xd9); // ends at the picture's own end marker
  });

  for (const [name, type] of [
    ["gps-tags.webm", "video/webm"],
    ["gps.webm", "video/webm"],
  ] as const) {
    test(`${name}: tags, location, title and date removed, same length`, async () => {
      const before = await bytesOf(load(name, type));
      const out = await cleanMediaFile(load(name, type), VIDEO_KINDS);
      const after = await bytesOf(out);
      for (const s of ["+51.5012", "Home driveway", "filmed at home"])
        expect(has(after, s)).toBe(false);
      // No Tags element left (the index may still name its ID as a pointer).
      const tags = Buffer.from([0x12, 0x54, 0xc3, 0x67]);
      const buf = Buffer.from(after);
      for (let k = buf.indexOf(tags); k >= 0; k = buf.indexOf(tags, k + 1))
        expect([buf[k - 3], buf[k - 2], buf[k - 1]]).toEqual([0x53, 0xab, 0x84]);
      // The recording date (DateUTC id, size and 8 value bytes) is gone.
      const d = Buffer.from(before).indexOf(Buffer.from([0x44, 0x61, 0x88]));
      if (d >= 0) expect(buf.includes(Buffer.from(before.subarray(d, d + 11)))).toBe(false);
      expect(after.length).toBe(before.length);
      expect(out.type).toBe(type);
    });
  }

  test("a browser-recorded WebM (open-ended clusters) is accepted", async () => {
    const out = await cleanMediaFile(load("recorder.webm", "video/webm"), VIDEO_KINDS);
    expect(out.type).toBe("video/webm");
  });

  for (const [name, type] of [
    ["gps-dated.mp4", "video/mp4"],
    ["gps-dated.mov", "video/quicktime"],
  ] as const) {
    test(`${name}: created/modified dates zeroed in mvhd, tkhd and mdhd`, async () => {
      const dates = (b: Uint8Array) =>
        ["mvhd", "tkhd", "mdhd"].map((box) => {
          const i = Buffer.from(b).indexOf(Buffer.from(box, "latin1")) + 4;
          const n = b[i] === 1 ? 16 : 8;
          return Buffer.from(b.subarray(i + 4, i + 4 + n)).toString("hex");
        });
      const before = dates(await bytesOf(load(name, type)));
      expect(before.every((h) => /[1-9a-f]/.test(h))).toBe(true); // really dated
      const after = dates(await bytesOf(await cleanMediaFile(load(name, type), VIDEO_KINDS)));
      expect(after.every((h) => /^0+$/.test(h))).toBe(true);
    });
  }

  test("a file we already cleaned isn't processed again", async () => {
    const out = await cleanMediaFile(load("gps.jpg", "image/jpeg"), IMAGE_KINDS);
    expect(await cleanMediaFile(out, IMAGE_KINDS)).toBe(out);
    // ...but a cleaned photo still can't pass as a video.
    expect(await cleanMediaFile(out, VIDEO_KINDS).catch((e: unknown) => e)).toBeInstanceOf(
      MetadataError,
    );
  });

  test("the original file is never changed", async () => {
    const f = load("gps.mov", "video/quicktime");
    const before = await bytesOf(f);
    await cleanMediaFile(f, VIDEO_KINDS);
    expect(Buffer.from(await bytesOf(f)).equals(Buffer.from(before))).toBe(true);
  });
});

describe("fails closed", () => {
  const refused: [string, string, typeof IMAGE_KINDS][] = [
    ["not-an-image.jpg", "image/jpeg", IMAGE_KINDS],
    ["truncated.jpg", "image/jpeg", IMAGE_KINDS],
    ["truncated.png", "image/png", IMAGE_KINDS],
    ["gps.jpg", "video/mp4", VIDEO_KINDS], // a photo sent as a video
    ["gps.mp4", "image/jpeg", IMAGE_KINDS], // a video sent as a photo
  ];
  for (const [name, type, kinds] of refused) {
    test(`${name} as ${type} is refused with a clear message`, async () => {
      const err = await cleanMediaFile(load(name, type), kinds).catch((e: unknown) => e);
      expect(err).toBeInstanceOf(MetadataError);
      expect((err as Error).message).toContain("wasn't uploaded");
      expect((err as Error).message).toContain(name);
    });
  }
});
