import { expect, test } from "bun:test";
import { readFileSync } from "fs";
import { GARAGE_PHOTO_ACCEPT, prepareGaragePhoto } from "../src/lib/garagePhoto";
import { sniff } from "../src/lib/stripMetadata";
const fixtures = import.meta.dir + "/fixtures/metadata/";
const file = (name: string, mime = "") =>
  new File([readFileSync(fixtures + name)], name, { type: mime });
const noConvert = async (): Promise<Blob> => {
  throw new Error("Unexpected conversion");
};
const fakeHeic = () =>
  new File(
    [
      new Uint8Array([
        0, 0, 0, 20, 102, 116, 121, 112, 104, 101, 105, 99, 0, 0, 0, 0, 104, 101, 105, 99,
      ]),
    ],
    "IMG.HEIC",
    { type: "image/heic" },
  );
test("GPS tagged JPEG from iPhone with missing MIME is cleaned and usable", async () => {
  const original = file("gps.jpg");
  const cleaned = await prepareGaragePhoto(original, noConvert);
  expect(cleaned.type).toBe("image/jpeg");
  const b = Buffer.from(await cleaned.arrayBuffer());
  expect(sniff(b)).toBe("jpeg");
  for (const tag of ["GPSLatitude", "FakeCam", "SERIAL123", "xmpmeta"])
    expect(b.includes(tag)).toBe(false);
});
test("HEIC still image goes through local pixel converter, then privacy check", async () => {
  let invoked = false;
  const prepared = await prepareGaragePhoto(fakeHeic(), async (blob) => {
    invoked = true;
    expect(blob.type).toBe("image/heic");
    return file("gps-upright.jpg", "image/jpeg");
  });
  expect(invoked).toBe(true);
  expect(prepared.type).toBe("image/jpeg");
  expect(Buffer.from(await prepared.arrayBuffer()).includes("GPSLatitude")).toBe(false);
  expect(GARAGE_PHOTO_ACCEPT).toContain(".heic");
});
test("conversion errors and unexpected output never reach storage", async () => {
  await expect(
    prepareGaragePhoto(fakeHeic(), async () => {
      throw new Error("Cannot decode");
    }),
  ).rejects.toThrow("Cannot decode");
  await expect(
    prepareGaragePhoto(fakeHeic(), async () => new Blob(["not JPEG"], { type: "image/jpeg" })),
  ).rejects.toThrow("safe JPEG");
  await expect(prepareGaragePhoto(file("gps.mp4", "image/heic"), noConvert)).rejects.toThrow(
    "Choose a JPEG",
  );
  await expect(prepareGaragePhoto(new File([], "empty.jpg"), noConvert)).rejects.toThrow("50 MB");
  await expect(
    prepareGaragePhoto(new File([new Uint8Array(51 * 1024 * 1024)], "big.jpg"), noConvert),
  ).rejects.toThrow("50 MB");
});
test("invalid metadata path can recover only through a safe JPEG", async () => {
  const recovered = await prepareGaragePhoto(file("truncated.jpg", "image/jpeg"), async () =>
    file("gps-upright.jpg", "image/jpeg"),
  );
  expect(recovered.type).toBe("image/jpeg");
  expect(Buffer.from(await recovered.arrayBuffer()).includes("GPSLatitude")).toBe(false);
});
