// Client-side image optimization before upload: resize + WebP conversion
// in the browser, so each jersey photo lands around 100–300KB instead of
// several MB. ImageKit free storage (3GB) then holds tens of thousands
// of photos (Supabase Storage fallback: 1GB, still thousands).

export interface OptimizedImage {
  file: File;
  originalSize: number;
  optimizedSize: number;
  width: number;
  height: number;
}

/**
 * Compress an image file to a JPEG data URL that is safe to carry inside
 * cart/order JSON (customer design uploads cannot use admin-only storage).
 * Resizes to max 1000px, then steps quality/size down until the encoded
 * data URL is at most ~480KB. Throws for non-images or oversized files.
 */
export async function imageFileToDataUrl(
  file: File,
  maxDimension = 1000,
  maxDataUrlLength = 480_000
): Promise<string> {
  if (!file.type.startsWith("image/") || file.type === "image/svg+xml")
    throw new Error("Please choose a JPG, PNG or WebP image.");
  if (file.size > 15 * 1024 * 1024)
    throw new Error("Image is too large. Please choose one under 15 MB.");

  const bitmap = await createImageBitmap(file);
  try {
    let dimension = maxDimension;
    let quality = 0.8;
    for (let attempt = 0; attempt < 8; attempt++) {
      const scale = Math.min(1, dimension / Math.max(bitmap.width, bitmap.height));
      const width = Math.max(1, Math.round(bitmap.width * scale));
      const height = Math.max(1, Math.round(bitmap.height * scale));
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Could not read that image. Please try another one.");
      ctx.fillStyle = "#ffffff"; // JPEG has no transparency
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(bitmap, 0, 0, width, height);
      const dataUrl = canvas.toDataURL("image/jpeg", quality);
      if (dataUrl.length <= maxDataUrlLength) return dataUrl;
      if (quality > 0.45) quality -= 0.12;
      else dimension = Math.round(dimension * 0.75);
    }
    throw new Error("That image is too detailed to upload. Please try a smaller one.");
  } finally {
    bitmap.close();
  }
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/**
 * Resize to max `maxDimension`px on the longest side and re-encode as
 * WebP (quality 0.82). Falls back to the original file if the browser
 * cannot decode/encode it (e.g. some HEIC files).
 */
export async function optimizeImage(
  file: File,
  maxDimension = 1200,
  quality = 0.82
): Promise<OptimizedImage> {
  const fallback: OptimizedImage = {
    file,
    originalSize: file.size,
    optimizedSize: file.size,
    width: 0,
    height: 0,
  };
  if (!file.type.startsWith("image/") || file.type === "image/svg+xml") return fallback;

  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, maxDimension / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return fallback;
    ctx.drawImage(bitmap, 0, 0, width, height);
    bitmap.close();

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/webp", quality)
    );
    if (!blob) return fallback;

    // Keep the original only if optimization somehow made it bigger.
    if (blob.size >= file.size && scale === 1) return { ...fallback, width, height };

    const name = file.name.replace(/\.[^.]+$/, "") + ".webp";
    const optimized = new File([blob], name, { type: "image/webp" });
    return {
      file: optimized,
      originalSize: file.size,
      optimizedSize: optimized.size,
      width,
      height,
    };
  } catch {
    return fallback;
  }
}
