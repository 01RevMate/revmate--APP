import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { cleanMediaFile, IMAGE_KINDS } from "@/lib/stripMetadata";

// Client-side guardrails matching the storage buckets' server-side
// file_size_limit / allowed_mime_types (drizzle/migrations/0008, 0010, 0031) —
// this just gives instant feedback; the server enforces the real limit
// regardless of what the browser sends. Every photo bucket (posts, adverts,
// garage, profile, business, group and chat photos) accepts up to 50MB.
export const MAX_IMAGE_BYTES = 50 * 1024 * 1024; // 50MB
export const MAX_POST_IMAGE_BYTES = 50 * 1024 * 1024; // 50MB
export const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];

export function validateImageFile(file: File, maxBytes: number = MAX_IMAGE_BYTES): string | null {
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    return `${file.name} isn't a supported image type.`;
  }
  if (file.size > maxBytes) {
    return `${file.name} is over ${maxBytes / (1024 * 1024)}MB.`;
  }
  return null;
}

export async function uploadImage(
  bucket: "post-images" | "user-media",
  userId: string,
  file: File,
): Promise<string> {
  // Hidden details (GPS location, camera, dates) are removed first; if that
  // can't be done safely the upload stops with a clear message.
  const clean = await cleanImage(file);
  const ext = EXT[clean.type] ?? "jpg";
  const path = `${userId}/${crypto.randomUUID()}.${ext}`;
  const { error: uploadError } = await supabase.storage
    .from(bucket)
    .upload(path, clean, { contentType: clean.type });
  if (uploadError) throw uploadError;
  const { data } = supabase.storage.from(bucket).getPublicUrl(path);
  return data.publicUrl;
}

// Cropped output always arrives as a JPEG blob, so phone-camera formats
// (HEIC and friends) never reach storage.
export async function uploadImageBlob(
  bucket: "post-images" | "user-media",
  userId: string,
  blob: Blob,
): Promise<string> {
  const clean = await cleanImage(blob);
  const path = `${userId}/${crypto.randomUUID()}.${EXT[clean.type] ?? "jpg"}`;
  const { error: uploadError } = await supabase.storage
    .from(bucket)
    .upload(path, clean, { contentType: clean.type });
  if (uploadError) throw uploadError;
  const { data } = supabase.storage.from(bucket).getPublicUrl(path);
  return data.publicUrl;
}

const EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};

/** Every photo upload goes through this: same picture, no location or camera details. */
export function cleanImage(file: Blob & { name?: string }): Promise<File> {
  return cleanMediaFile(file, IMAGE_KINDS);
}

/**
 * Looks at a picture the person just chose and warns, without blocking, when it
 * is likely to look wrong: too small or blurry, a very heavy file, or an odd
 * shape that grids and thumbnails will crop. Call it after validateImageFile.
 */
export function warnAboutImage(file: File): void {
  if (typeof window === "undefined" || file.type === "image/gif") return;
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.onload = () => {
    URL.revokeObjectURL(url);
    const { naturalWidth: w, naturalHeight: h } = img;
    const shortSide = Math.min(w, h);
    const ratio = w / h;
    const warnings: string[] = [];
    if (shortSide < 400) {
      warnings.push(`is very small (${w}×${h}) and will look blurry. Use a larger photo.`);
    } else if (shortSide < 800) {
      warnings.push(`is on the small side (${w}×${h}) and may look soft on big screens.`);
    }
    if (Math.max(w, h) > 6000) {
      warnings.push(`is huge (${w}×${h}) and will load slowly. A smaller export is fine.`);
    } else if (file.size > 20 * 1024 * 1024) {
      warnings.push(
        `is a heavy file (${(file.size / (1024 * 1024)).toFixed(1)}MB) and will load slowly.`,
      );
    }
    if (ratio > 2.2 || ratio < 0.55) {
      warnings.push("has an unusual shape and may be cropped in thumbnails and grids.");
    }
    for (const warning of warnings) toast.warning(`${file.name} ${warning}`, { duration: 7000 });
  };
  img.onerror = () => URL.revokeObjectURL(url);
  img.src = url;
}
