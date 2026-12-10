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
