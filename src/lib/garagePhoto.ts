// Garage photos accept the existing 50 MB storage policy; still photos are
// optimised toward 5 MB where possible. Original phone
// files are processed on-device; an unsafe or unreadable original never uploads.
import { cleanMediaFile, IMAGE_KINDS, sniff } from "./stripMetadata";

export const GARAGE_PHOTO_ACCEPT =
  "image/jpeg,image/png,image/webp,image/gif,image/heic,image/heif,.heic,.heif";
const MAX_UPLOAD = 5 * 1024 * 1024;
const MAX_INPUT = 50 * 1024 * 1024;
const MAX_EDGE = 2048;
const MAX_PIXELS = 50_000_000;

function heif(bytes: Uint8Array): boolean {
  if (bytes.length < 16 || String.fromCharCode(...bytes.subarray(4, 8)) !== "ftyp") return false;
  const length = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint32(0);
  if (length < 16 || length > bytes.length || length > 4096) return false;
  for (let i = 8; i + 4 <= length; i += 4) {
    if (i === 12) continue;
    if (
      ["heic", "heix", "hevc", "hevx", "heif"].includes(
        String.fromCharCode(...bytes.subarray(i, i + 4)),
      )
    )
      return true;
  }
  return false;
}

async function localJpeg(file: Blob): Promise<Blob> {
  if (typeof document === "undefined") throw new Error("Photo conversion is unavailable here.");
  const url = URL.createObjectURL(file);
  const image = new Image();
  try {
    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(
        () =>
          reject(
            new Error("The photo took too long to open. Try again or choose a smaller image."),
          ),
        15000,
      );
      image.onload = () => {
        clearTimeout(timer);
        resolve();
      };
      image.onerror = () => {
        clearTimeout(timer);
        reject(
          new Error(
            "This phone or browser could not open the photo. Choose a JPEG or screenshot instead.",
          ),
        );
      };
      image.src = url;
    });
    const w = image.naturalWidth,
      h = image.naturalHeight;
    if (!w || !h || w * h > MAX_PIXELS)
      throw new Error("The photo is too large to process safely. Choose a smaller image.");
    const scale = Math.min(1, MAX_EDGE / Math.max(w, h));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(w * scale));
    canvas.height = Math.max(1, Math.round(h * scale));
    try {
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Your browser cannot process this photo.");
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
      for (const quality of [0.9, 0.75, 0.55]) {
        const blob = await new Promise<Blob>((resolve, reject) => {
          const timer = setTimeout(
            () => reject(new Error("Photo conversion timed out. Try again.")),
            15000,
          );
          canvas.toBlob(
            (result) => {
              clearTimeout(timer);
              if (result) resolve(result);
              else reject(new Error("The photo could not be converted safely."));
            },
            "image/jpeg",
            quality,
          );
        });
        if (blob.size <= MAX_UPLOAD) return blob;
      }
      throw new Error("The photo is still too large after processing. Choose a smaller image.");
    } finally {
      canvas.width = canvas.height = 1;
    }
  } finally {
    image.onload = image.onerror = null;
    image.src = "";
    URL.revokeObjectURL(url);
  }
}

export async function prepareGaragePhoto(
  file: File,
  convert: (blob: Blob) => Promise<Blob> = localJpeg,
): Promise<File> {
  if (!file.size || file.size > MAX_INPUT) throw new Error("Choose a photo up to 50 MB.");
  let bytes: Uint8Array;
  try {
    bytes = new Uint8Array(await file.arrayBuffer());
  } catch {
    throw new Error("The selected photo could not be read. Try choosing it again.");
  }
  const kind = sniff(bytes);
  const phonePhoto = kind === "isobmff" && heif(bytes);
  if (!phonePhoto && kind !== "jpeg" && kind !== "png" && kind !== "webp" && kind !== "gif") {
    throw new Error("Choose a JPEG, PNG, WebP, GIF or supported iPhone photo.");
  }
  // Keep the original picture and colour where possible; metadata removal
  // operates on the actual bytes, even if the picker gives no MIME type.
  let safeOriginal: File | undefined;
  if (!phonePhoto) {
    try {
      const cleaned = await cleanMediaFile(file, IMAGE_KINDS);
      if (cleaned.size <= MAX_INPUT) safeOriginal = cleaned;
      if (
        cleaned.size <= MAX_UPLOAD ||
        ((kind === "gif" || kind === "webp") && cleaned.size <= MAX_INPUT)
      )
        return cleaned;
    } catch {
      /* A still photo can safely be recovered from decoded pixels. */
    }
    if (kind === "gif" || kind === "webp") {
      throw new Error(
        "This GIF or WebP could not be safely prepared. Choose a smaller image or JPEG.",
      );
    }
  }
  // Re-encode only actual still-image bytes. The canvas is made from pixels,
  // not from the source file's EXIF/GPS. Run the same privacy cleaner again.
  const mime = phonePhoto ? "image/heic" : kind === "png" ? "image/png" : "image/jpeg";
  let jpeg: Blob;
  try {
    jpeg = await convert(new Blob([bytes as BlobPart], { type: mime }));
  } catch (error) {
    // A successfully cleaned still photo within the actual storage limit can
    // be uploaded even if this browser cannot resize it. Never use raw bytes.
    if (safeOriginal) return safeOriginal;
    throw error;
  }
  if (
    !jpeg.size ||
    jpeg.size > MAX_UPLOAD ||
    sniff(new Uint8Array(await jpeg.arrayBuffer())) !== "jpeg"
  )
    throw new Error("The photo could not be converted to a safe JPEG.");
  return cleanMediaFile(new File([jpeg], "garage-photo.jpg", { type: "image/jpeg" }), IMAGE_KINDS);
}
