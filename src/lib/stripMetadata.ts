/**
 * Removes hidden details (GPS location, camera serials, dates, comments,
 * XMP/IPTC) from photos and videos before they're uploaded. Pure byte work,
 * no re-encoding, so quality is exactly the same:
 *
 *   JPEG  drops EXIF, XMP, IPTC, comments and other APP blocks; keeps colour
 *         (ICC, Adobe) and writes back only the rotation tag, so photos stay
 *         the right way up.
 *   PNG   keeps only image and colour chunks; text, time and EXIF go (rotation
 *         is written back the same way).
 *   WebP  drops EXIF and XMP chunks (rotation kept for extended WebP).
 *   GIF   drops comments and XMP; keeps animation loops and colour profiles.
 *   MP4 / MOV  metadata boxes (udta/meta, where phones put location) and
 *         timed metadata tracks are blanked to zeros and marked "free" in place,
 *         and the created/modified stamps are zeroed; the layout doesn't move.
 *   WebM  Tags, Attachments and Chapters, plus the recording date and title,
 *         are overwritten with Void elements of the same length.
 *
 * Anything that can't be read safely throws MetadataError, and the upload
 * stops (fail closed): nothing half-cleaned is ever uploaded.
 */

export class MetadataError extends Error {
  constructor(name: string) {
    super(
      `We couldn't remove hidden details (like location) from ${name}, so it wasn't uploaded. Try another photo, or a screenshot of it.`,
    );
    this.name = "MetadataError";
  }
}

class Malformed extends Error {}
const fail = (why: string): never => {
  throw new Malformed(why);
};

export type MediaKind = "jpeg" | "png" | "webp" | "gif" | "isobmff" | "webm";

/** What the bytes really are (the browser's file type can be wrong). */
export function sniff(b: Uint8Array): MediaKind | null {
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpeg";
  if (b.length >= 8 && b[0] === 0x89 && ascii(b, 1, 3) === "PNG") return "png";
  if (b.length >= 12 && ascii(b, 0, 4) === "RIFF" && ascii(b, 8, 4) === "WEBP") return "webp";
  if (b.length >= 6 && (ascii(b, 0, 6) === "GIF87a" || ascii(b, 0, 6) === "GIF89a")) return "gif";
  if (b.length >= 8 && ["ftyp", "moov", "mdat", "wide", "free", "skip"].includes(ascii(b, 4, 4)))
    return "isobmff";
  if (b.length >= 4 && b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3)
    return "webm";
  return null;
}

const MIME: Record<MediaKind, string> = {
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
  isobmff: "video/mp4",
  webm: "video/webm",
};

/** Cleans bytes of a known kind. Throws Malformed if they can't be read safely. */
export function stripBytes(b: Uint8Array, kind: MediaKind): Uint8Array {
  switch (kind) {
    case "jpeg":
      return stripJpeg(b);
    case "png":
      return stripPng(b);
    case "webp":
      return stripWebp(b);
    case "gif":
      return stripGif(b);
    case "isobmff":
      return stripIsoBmff(b);
    case "webm":
      return stripWebm(b);
  }
}

/**
 * The upload-ready copy of a photo or video, with hidden details removed.
 * Throws MetadataError (with a friendly message) if it can't be done safely.
 */
export async function cleanMediaFile(
  file: Blob & { name?: string },
  allow: MediaKind[],
): Promise<File> {
  // Already cleaned by us (e.g. checked before posting): no second pass.
  const done = cleaned.get(file);
  if (done && allow.includes(done)) return file as File;
  const name = file.name || "this file";
  let bytes: Uint8Array;
  try {
    bytes = new Uint8Array(await file.arrayBuffer());
  } catch {
    throw new MetadataError(name);
  }
  const kind = sniff(bytes);
  if (!kind || !allow.includes(kind)) throw new MetadataError(name);
  try {
    const out = stripBytes(bytes, kind);
    // A .mov stays a .mov (same container family, browsers play both).
    const type = kind === "isobmff" && file.type === "video/quicktime" ? file.type : MIME[kind];
    const result = new File([out as BlobPart], name, { type });
    cleaned.set(result, kind);
    return result;
  } catch {
    throw new MetadataError(name);
  }
}

const cleaned = new WeakMap<Blob, MediaKind>();

export const IMAGE_KINDS: MediaKind[] = ["jpeg", "png", "webp", "gif"];
export const VIDEO_KINDS: MediaKind[] = ["isobmff", "webm"];

// ---------- helpers ----------

function ascii(b: Uint8Array, at: number, len: number) {
  let s = "";
  for (let i = 0; i < len && at + i < b.length; i++) s += String.fromCharCode(b[at + i]!);
  return s;
}
const u16be = (b: Uint8Array, i: number) => (b[i]! << 8) | b[i + 1]!;
const u32be = (b: Uint8Array, i: number) =>
  ((b[i]! << 24) | (b[i + 1]! << 16) | (b[i + 2]! << 8) | b[i + 3]!) >>> 0;
const u32le = (b: Uint8Array, i: number) =>
  (b[i]! | (b[i + 1]! << 8) | (b[i + 2]! << 16) | (b[i + 3]! << 24)) >>> 0;

function concat(parts: Uint8Array[]): Uint8Array {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
}

/** Reads the EXIF Orientation (1–8) from TIFF bytes; 1 if absent or unreadable. */
export function tiffOrientation(t: Uint8Array): number {
  if (t.length < 8) return 1;
  const order = ascii(t, 0, 2);
  if (order !== "II" && order !== "MM") return 1;
  const le = order === "II";
  const r16 = (i: number) => (le ? t[i]! | (t[i + 1]! << 8) : u16be(t, i));
  const r32 = (i: number) => (le ? u32le(t, i) : u32be(t, i));
  if (r16(2) !== 42) return 1;
  const ifd = r32(4);
  if (ifd + 2 > t.length) return 1;
  const n = r16(ifd);
  for (let k = 0; k < n; k++) {
    const e = ifd + 2 + k * 12;
    if (e + 12 > t.length) return 1;
    if (r16(e) === 0x0112 && r16(e + 2) === 3) {
      const v = r16(e + 8);
      return v >= 1 && v <= 8 ? v : 1;
    }
  }
  return 1;
}

/** A tiny TIFF with only the Orientation tag (no location, dates or device details). */
export function orientationTiff(o: number): Uint8Array {
  // prettier-ignore
  return new Uint8Array([
    0x4d, 0x4d, 0x00, 0x2a, 0x00, 0x00, 0x00, 0x08, // "MM", 42, IFD0 at 8
    0x00, 0x01, // one entry
    0x01, 0x12, 0x00, 0x03, 0x00, 0x00, 0x00, 0x01, 0x00, o, 0x00, 0x00, // Orientation SHORT = o
    0x00, 0x00, 0x00, 0x00, // no next IFD
  ]);
}
const EXIF_HEADER = new Uint8Array([0x45, 0x78, 0x69, 0x66, 0x00, 0x00]); // "Exif\0\0"

// ---------- JPEG ----------

function stripJpeg(b: Uint8Array): Uint8Array {
  const keep: Uint8Array[] = [b.subarray(0, 2)];
  let orientation = 1;
  let afterApp0 = 1; // where the rotation block goes (after JFIF if present)
  let i = 2;
  for (;;) {
    if (i >= b.length) fail("jpeg: no image data");
    if (b[i] !== 0xff) fail("jpeg: bad marker");
    let m = b[i + 1]!;
    while (m === 0xff) {
      i++;
      m = b[i + 1]!;
    }
    if (m === 0xd9) {
      keep.push(b.subarray(i, i + 2));
      break;
    }
    if (m === 0x01 || (m >= 0xd0 && m <= 0xd7)) {
      keep.push(b.subarray(i, i + 2));
      i += 2;
      continue;
    }
    if (i + 4 > b.length) fail("jpeg: truncated");
    const len = u16be(b, i + 2);
    if (len < 2 || i + 2 + len > b.length) fail("jpeg: bad length");
    const seg = b.subarray(i, i + 2 + len);
    const body = b.subarray(i + 4, i + 2 + len);
    if (m === 0xda) {
      // Start of scan: copy the compressed picture data untouched up to the
      // next real marker (FF00 is an escaped byte, FFD0–D7 are restarts).
      // Progressive photos have several scans, so the loop carries on; at
      // the end-of-image marker it stops, which also drops anything phones
      // tack on after the picture (extra images, maker trailers).
      let j = i + 2 + len;
      while (j < b.length - 1) {
        if (b[j] === 0xff) {
          const n = b[j + 1]!;
          if (n !== 0x00 && n !== 0xff && !(n >= 0xd0 && n <= 0xd7)) break;
        }
        j++;
      }
      if (j >= b.length - 1) fail("jpeg: picture data cut short");
      keep.push(b.subarray(i, j));
      i = j;
      continue;
    }
    let drop = false;
    if (m === 0xe1) {
      if (ascii(body, 0, 6) === "Exif\0\0") orientation = tiffOrientation(body.subarray(6));
      drop = true; // EXIF, XMP and anything else in APP1
    } else if (m === 0xe0) {
      drop = !(ascii(body, 0, 5) === "JFIF\0" || ascii(body, 0, 5) === "JFXX\0");
    } else if (m === 0xe2) {
      drop = ascii(body, 0, 12) !== "ICC_PROFILE\0"; // keep colour, drop MPF/FlashPix
    } else if (m === 0xee) {
      drop = ascii(body, 0, 5) !== "Adobe"; // Adobe colour transform is needed to decode
    } else if (m >= 0xe3 && m <= 0xef) {
      drop = true; // other APP blocks: IPTC (APP13), maker data…
    } else if (m === 0xfe) {
      drop = true; // comments
    }
    if (!drop) {
      keep.push(seg);
      if (m === 0xe0 && keep.length === 2) afterApp0 = 2;
    }
    i += 2 + len;
  }
  if (orientation > 1) {
    const tiff = orientationTiff(orientation);
    const len = 2 + EXIF_HEADER.length + tiff.length;
    const app1 = concat([new Uint8Array([0xff, 0xe1, len >> 8, len & 0xff]), EXIF_HEADER, tiff]);
    keep.splice(afterApp0, 0, app1);
  }
  return concat(keep);
}

// ---------- PNG ----------

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(parts: Uint8Array[]) {
  let c = 0xffffffff;
  for (const p of parts)
    for (let i = 0; i < p.length; i++) c = CRC_TABLE[(c ^ p[i]!) & 0xff]! ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
const be32 = (n: number) => new Uint8Array([n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255]);
const le32 = (n: number) => new Uint8Array([n & 255, (n >>> 8) & 255, (n >>> 16) & 255, n >>> 24]);

// Image, transparency, colour and animation chunks. Everything else (tEXt,
// zTXt, iTXt, tIME, eXIf and unknown/private chunks) is dropped.
const PNG_KEEP = new Set([
  "IHDR",
  "PLTE",
  "IDAT",
  "IEND",
  "tRNS",
  "gAMA",
  "cHRM",
  "sRGB",
  "iCCP",
  "sBIT",
  "pHYs",
  "bKGD",
  "hIST",
  "sPLT",
  "acTL",
  "fcTL",
  "fdAT",
  "cICP",
  "mDCV",
  "cLLI",
]);

function stripPng(b: Uint8Array): Uint8Array {
  const keep: Uint8Array[] = [b.subarray(0, 8)];
  let orientation = 1;
  let i = 8;
  let ended = false;
  while (i < b.length) {
    if (i + 12 > b.length) fail("png: truncated");
    const len = u32be(b, i);
    const type = ascii(b, i + 4, 4);
    if (i + 12 + len > b.length) fail("png: bad length");
    if (type === "eXIf") orientation = tiffOrientation(b.subarray(i + 8, i + 8 + len));
    if (PNG_KEEP.has(type)) keep.push(b.subarray(i, i + 12 + len));
    i += 12 + len;
    if (type === "IEND") {
      ended = true;
      break;
    }
  }
  if (!ended || ascii(b, 12, 4) !== "IHDR") fail("png: not a complete image");
  if (orientation > 1) {
    const data = orientationTiff(orientation);
    const type = new Uint8Array([0x65, 0x58, 0x49, 0x66]); // "eXIf"
    const chunk = concat([be32(data.length), type, data, be32(crc32([type, data]))]);
    keep.splice(2, 0, chunk); // straight after IHDR, before any image data
  }
  return concat(keep);
}

// ---------- WebP ----------

const WEBP_KEEP = new Set(["VP8 ", "VP8L", "VP8X", "ALPH", "ANIM", "ANMF", "ICCP"]);

function stripWebp(b: Uint8Array): Uint8Array {
  const riffEnd = 8 + u32le(b, 4);
  if (riffEnd > b.length + 1) fail("webp: bad size");
  const chunks: Uint8Array[] = [];
  let orientation = 1;
  let vp8x: Uint8Array | null = null;
  let i = 12;
  const end = Math.min(riffEnd, b.length);
  while (i < end) {
    if (i + 8 > end) fail("webp: truncated");
    const type = ascii(b, i, 4);
    const size = u32le(b, i + 4);
    const padded = size + (size & 1);
    if (i + 8 + size > end) fail("webp: bad chunk");
    const chunk = b.slice(i, Math.min(i + 8 + padded, end));
    if (type === "EXIF") {
      let t = b.subarray(i + 8, i + 8 + size);
      if (ascii(t, 0, 6) === "Exif\0\0") t = t.subarray(6);
      orientation = tiffOrientation(t);
    }
    if (WEBP_KEEP.has(type)) {
      if (type === "VP8X") vp8x = chunk;
      chunks.push(chunk);
    }
    i += 8 + padded;
  }
  if (!chunks.some((c) => ["VP8 ", "VP8L", "ANMF"].includes(ascii(c, 0, 4))))
    fail("webp: no image data");
  if (vp8x) {
    vp8x[8] = vp8x[8]! & ~0x0c; // clear the EXIF and XMP flags
    if (orientation > 1) {
      const data = orientationTiff(orientation);
      chunks.push(concat([new Uint8Array([0x45, 0x58, 0x49, 0x46]), le32(data.length), data]));
      vp8x[8] = vp8x[8]! | 0x08;
    }
  }
  const body = concat(chunks);
  return concat([
    new Uint8Array([0x52, 0x49, 0x46, 0x46]),
    le32(4 + body.length),
    new Uint8Array([0x57, 0x45, 0x42, 0x50]),
    body,
  ]);
}

// ---------- GIF ----------

function stripGif(b: Uint8Array): Uint8Array {
  if (b.length < 13) fail("gif: truncated");
  const keep: Uint8Array[] = [];
  const packed = b[10]!;
  let i = 13 + (packed & 0x80 ? 3 * (1 << ((packed & 7) + 1)) : 0);
  if (i > b.length) fail("gif: truncated");
  keep.push(b.subarray(0, i));
  const subBlocksEnd = (at: number) => {
    let j = at;
    for (;;) {
      if (j >= b.length) fail("gif: truncated");
      const n = b[j]!;
      j += 1 + n;
      if (n === 0) return j;
    }
  };
  for (;;) {
    if (i >= b.length) fail("gif: no trailer");
    const t = b[i]!;
    if (t === 0x3b) {
      keep.push(b.subarray(i, i + 1));
      break;
    }
    if (t === 0x2c) {
      if (i + 10 > b.length) fail("gif: truncated");
      const p = b[i + 9]!;
      const start = i;
      i += 10 + (p & 0x80 ? 3 * (1 << ((p & 7) + 1)) : 0);
      i = subBlocksEnd(i + 1); // LZW code size, then image data
      keep.push(b.subarray(start, i));
    } else if (t === 0x21) {
      const label = b[i + 1];
      const start = i;
      const end = subBlocksEnd(i + 2);
      let drop = label === 0xfe; // comment
      if (label === 0xff) {
        const id = ascii(b, i + 3, 11);
        drop = !(id === "NETSCAPE2.0" || id === "ANIMEXTS1.0" || id.startsWith("ICCRGBG1"));
      }
      if (!drop) keep.push(b.subarray(start, end));
      i = end;
    } else {
      fail("gif: unknown block");
    }
  }
  return concat(keep);
}

// ---------- MP4 / MOV ----------

// XMP in a top-level uuid box (BE7ACFCB-97A9-42E8-9C71-999491E3AFAC).
const XMP_UUID = [
  0xbe, 0x7a, 0xcf, 0xcb, 0x97, 0xa9, 0x42, 0xe8, 0x9c, 0x71, 0x99, 0x94, 0x91, 0xe3, 0xaf, 0xac,
];
const CONTAINERS = new Set(["moov", "trak", "mdia", "minf", "edts", "dinf", "stbl"]);
const FREE = [0x66, 0x72, 0x65, 0x65]; // "free"

type Box = { type: string; at: number; header: number; size: number };

function boxesIn(b: Uint8Array, start: number, end: number): Box[] {
  const out: Box[] = [];
  let i = start;
  while (i < end) {
    if (i + 8 > end) fail("mp4: truncated box");
    let size = u32be(b, i);
    const type = ascii(b, i + 4, 4);
    let header = 8;
    if (size === 1) {
      if (i + 16 > end) fail("mp4: truncated large box");
      size = u32be(b, i + 8) * 2 ** 32 + u32be(b, i + 12);
      header = 16;
    } else if (size === 0) {
      size = end - i;
    }
    if (size < header || i + size > end) fail("mp4: bad box size");
    out.push({ type, at: i, header, size });
    i += size;
  }
  return out;
}

/** Turns a box into zeros marked "free": players skip it and no offsets move. */
function blank(b: Uint8Array, box: Box) {
  b.set(FREE, box.at + 4);
  b.fill(0, box.at + box.header, box.at + box.size);
}

const child = (b: Uint8Array, parent: Box, type: string) =>
  boxesIn(b, parent.at + parent.header, parent.at + parent.size).find((x) => x.type === type);

/**
 * A timed-metadata track (dashcam/GoPro GPS, Apple "mebx", camera motion) is
 * never needed to play the video and can hold a location trail. Its samples
 * in the media data are zeroed, then the track itself is blanked.
 */
function removeMetadataTrack(b: Uint8Array, trak: Box): boolean | "fragmented" {
  const mdia = child(b, trak, "mdia");
  const hdlr = mdia && child(b, mdia, "hdlr");
  if (!mdia || !hdlr) return false;
  const handler = ascii(b, hdlr.at + hdlr.header + 8, 4);
  const minf = child(b, mdia, "minf");
  const stbl = minf && child(b, minf, "stbl");
  const stsd = stbl && child(b, stbl, "stsd");
  const entry = stsd ? ascii(b, stsd.at + stsd.header + 12, 4) : "";
  const isMeta =
    handler === "meta" || handler === "camm" || ["gpmd", "camm", "mett", "mebx"].includes(entry);
  if (!isMeta) return false;
  if (!stbl) fail("mp4: metadata track without sample table");
  const stsz = child(b, stbl!, "stsz");
  const stsc = child(b, stbl!, "stsc");
  const stco = child(b, stbl!, "stco") ?? child(b, stbl!, "co64");
  if (!stsz || !stsc || !stco) fail("mp4: metadata track samples unreadable");
  const z = stsz!.at + stsz!.header;
  const fixed = u32be(b, z + 4);
  const count = u32be(b, z + 8);
  const sizeOf = (k: number) => (fixed ? fixed : u32be(b, z + 12 + 4 * k));
  if (!fixed && z + 12 + 4 * count > stsz!.at + stsz!.size) fail("mp4: bad sample sizes");
  const c = stsc!.at + stsc!.header;
  const runs = u32be(b, c + 4);
  const o = stco!.at + stco!.header;
  const chunks = u32be(b, o + 4);
  const wide = stco!.type === "co64";
  const offsetOf = (k: number) =>
    wide ? u32be(b, o + 8 + 8 * k) * 2 ** 32 + u32be(b, o + 12 + 8 * k) : u32be(b, o + 8 + 4 * k);
  if (o + 8 + chunks * (wide ? 8 : 4) > stco!.at + stco!.size) fail("mp4: bad chunk table");
  if (c + 8 + runs * 12 > stsc!.at + stsc!.size) fail("mp4: bad chunk map");
  // Streaming-style files keep samples in later fragments instead: say so.
  if (count === 0) return "fragmented";
  let sample = 0;
  for (let r = 0; r < runs; r++) {
    const first = u32be(b, c + 8 + 12 * r) - 1;
    const per = u32be(b, c + 12 + 12 * r);
    const last = r + 1 < runs ? u32be(b, c + 8 + 12 * (r + 1)) - 1 : chunks;
    for (let ch = first; ch < last && ch < chunks; ch++) {
      let at = offsetOf(ch);
      for (let k = 0; k < per && sample < count; k++, sample++) {
        const n = sizeOf(sample);
        if (at + n > b.length) fail("mp4: sample outside file");
        b.fill(0, at, at + n);
        at += n;
      }
    }
  }
  return true; // the caller blanks the track itself
}

/** Zeroes the created/modified stamps in mvhd, tkhd and mdhd (version 0 or 1). */
function zeroDates(b: Uint8Array, box: Box) {
  const at = box.at + box.header;
  const v = b[at];
  const n = v === 1 ? 16 : v === 0 ? 8 : fail("mp4: unknown header version");
  if (at + 4 + n > box.at + box.size) fail("mp4: header too short");
  b.fill(0, at + 4, at + 4 + n);
}

// Works in place: `b` is always our own copy from file.arrayBuffer().
function stripIsoBmff(b: Uint8Array): Uint8Array {
  let sawMoov = false;
  let fragmentedMeta = false;
  let removed: boolean | "fragmented" = false;
  const walk = (start: number, end: number, depth: number) => {
    for (const box of boxesIn(b, start, end)) {
      if (box.type === "moov") sawMoov = true;
      const isXmp =
        box.type === "uuid" && XMP_UUID.every((v, k) => b[box.at + box.header + k] === v);
      if (box.type === "udta" || box.type === "meta" || box.type === "XMP_" || isXmp) {
        blank(b, box);
      } else if (box.type === "mvhd" || box.type === "tkhd" || box.type === "mdhd") {
        zeroDates(b, box);
      } else if (box.type === "trak" && (removed = removeMetadataTrack(b, box))) {
        if (removed === "fragmented") fragmentedMeta = true;
        blank(b, box);
      } else if (CONTAINERS.has(box.type) && depth < 8) {
        walk(box.at + box.header, box.at + box.size, depth + 1);
      }
    }
  };
  walk(0, b.length, 0);
  if (!sawMoov) fail("mp4: no movie header");
  // A metadata track whose samples live in fragments can't be cleaned here.
  if (fragmentedMeta && boxesIn(b, 0, b.length).some((x) => x.type === "moof"))
    fail("mp4: fragmented metadata track");
  return b;
}

// ---------- WebM (Matroska) ----------

// Segment-level elements removed: Tags (any user/app tags, which can hold a
// location), Attachments and Chapters. Inside Info, the recording date
// (DateUTC) and Title go. Each becomes a Void element of the same length, so
// nothing else moves.
const MKV_SEGMENT = 0x18538067;
const MKV_CLUSTER = 0x1f43b675;
const MKV_INFO = 0x1549a966;
const MKV_DROP = new Set([0x1254c367, 0x1941a469, 0x1043a770]); // Tags, Attachments, Chapters
const MKV_INFO_DROP = new Set([0x4461, 0x7ba9]); // DateUTC, Title
const MKV_SEGMENT_KIDS = new Set([
  0x114d9b74, 0x1549a966, 0x1654ae6b, 0x1f43b675, 0x1c53bb6b, 0x1254c367, 0x1941a469, 0x1043a770,
  0xec, 0xbf,
]);
const MKV_CLUSTER_KIDS = new Set([0xe7, 0xa7, 0xab, 0xa3, 0xa0, 0xaf, 0x5854, 0xec, 0xbf]);

type El = { id: number; at: number; data: number; end: number; unknown: boolean };

function readEl(b: Uint8Array, i: number, limit: number): El {
  const first = b[i];
  if (first === undefined || first === 0) fail("webm: bad id");
  const idLen = Math.clz32(first!) - 23;
  if (idLen > 4 || i + idLen > limit) fail("webm: bad id");
  let id = 0;
  for (let k = 0; k < idLen; k++) id = id * 256 + b[i + k]!;
  const s = i + idLen;
  const sf = b[s];
  if (sf === undefined || sf === 0) fail("webm: bad size");
  const sLen = Math.clz32(sf!) - 23;
  if (s + sLen > limit) fail("webm: bad size");
  let size = sf! & (0xff >> sLen);
  let allOnes = size === 0xff >> sLen;
  for (let k = 1; k < sLen; k++) {
    size = size * 256 + b[s + k]!;
    if (b[s + k] !== 0xff) allOnes = false;
  }
  const data = s + sLen;
  if (allOnes) return { id, at: i, data, end: limit, unknown: true };
  if (data + size > limit) fail("webm: element runs past end");
  return { id, at: i, data, end: data + size, unknown: false };
}

/** Overwrites an element with a Void element of exactly the same length. */
function voidOut(b: Uint8Array, el: El) {
  const total = el.end - el.at;
  b.fill(0, el.at, el.end);
  b[el.at] = 0xec;
  if (total >= 2 && total - 2 < 127) {
    b[el.at + 1] = 0x80 | (total - 2); // 1-byte size
  } else if (total >= 9) {
    // 8-byte size: marker byte 0x01, then the length in the next 7 bytes.
    b[el.at + 1] = 0x01;
    let n = total - 9;
    for (let k = 7; k >= 1; k--) {
      b[el.at + 1 + k] = n % 256;
      n = Math.floor(n / 256);
    }
  } else {
    fail("webm: element too small");
  }
}

function stripWebm(b: Uint8Array): Uint8Array {
  const header = readEl(b, 0, b.length);
  if (header.id !== 0x1a45dfa3 || header.unknown) fail("webm: no header");
  const seg = readEl(b, header.end, b.length);
  if (seg.id !== MKV_SEGMENT) fail("webm: no segment");
  let i = seg.data;
  while (i < seg.end) {
    const el = readEl(b, i, seg.end);
    if (!MKV_SEGMENT_KIDS.has(el.id)) fail("webm: unknown element");
    if (el.unknown) {
      // Live recordings (e.g. a browser recorder) write clusters of unknown
      // length: walk their blocks until the next segment-level element.
      if (el.id !== MKV_CLUSTER) fail("webm: unknown-size element");
      let j = el.data;
      while (j < seg.end) {
        const kid = readEl(b, j, seg.end);
        if (!MKV_CLUSTER_KIDS.has(kid.id)) break;
        if (kid.unknown) fail("webm: unknown-size block");
        j = kid.end;
      }
      i = j;
      continue;
    }
    if (MKV_DROP.has(el.id)) voidOut(b, el);
    else if (el.id === MKV_INFO) {
      let j = el.data;
      while (j < el.end) {
        const kid = readEl(b, j, el.end);
        if (kid.unknown) fail("webm: unknown-size info");
        if (MKV_INFO_DROP.has(kid.id)) voidOut(b, kid);
        j = kid.end;
      }
    }
    i = el.end;
  }
  return b;
}
