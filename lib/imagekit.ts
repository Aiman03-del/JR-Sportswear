// ImageKit client upload helper (product/logo photos).
//
// ImageKit is the preferred image storage/CDN: free plan = 3GB storage +
// 20GB monthly bandwidth, vs Supabase free storage 1GB + 5GB egress.
// Uploads are signed server-side: the browser first asks
// /api/imagekit/auth for one-time authentication parameters (that route
// only answers for the signed-in admin and never exposes the private
// key), then uploads the file directly to ImageKit.
//
// When the NEXT_PUBLIC_IMAGEKIT_* env vars are missing this module
// reports "not configured" and lib/api.ts falls back to Supabase Storage.

const urlEndpoint = process.env.NEXT_PUBLIC_IMAGEKIT_URL_ENDPOINT;
const publicKey = process.env.NEXT_PUBLIC_IMAGEKIT_PUBLIC_KEY;

/** True when ImageKit env vars are set (Vercel env / .env.local). */
export const isImageKitConfigured = Boolean(urlEndpoint && publicKey);

interface ImageKitAuthParams {
  token: string;
  expire: number;
  signature: string;
}

interface ImageKitUploadResponse {
  url?: string;
  filePath?: string;
  message?: string;
  help?: string;
}

/**
 * Upload a file to ImageKit under `folder` (e.g. /jr-sportswear/products)
 * and return the CDN delivery URL with sensible transformations appended
 * (max width 1200, quality 82, auto format). Throws with a clear message
 * on any failure so the caller can fall back to Supabase Storage.
 */
export async function uploadToImageKit(file: File, folder: string): Promise<string> {
  if (!isImageKitConfigured) {
    throw new Error("ImageKit is not configured (NEXT_PUBLIC_IMAGEKIT_* env vars missing).");
  }

  const authRes = await fetch("/api/imagekit/auth", { method: "GET" });
  if (!authRes.ok) {
    const body = (await authRes.json().catch(() => null)) as { error?: string } | null;
    throw new Error(body?.error || `ImageKit auth failed (${authRes.status}).`);
  }
  const auth = (await authRes.json()) as ImageKitAuthParams;

  const form = new FormData();
  form.append("file", file);
  form.append("fileName", file.name || "image.webp");
  form.append("publicKey", publicKey as string);
  form.append("signature", auth.signature);
  form.append("expire", String(auth.expire));
  form.append("token", auth.token);
  form.append("folder", folder);
  form.append("useUniqueFileName", "true");

  const res = await fetch("https://upload.imagekit.io/api/v1/files/upload", {
    method: "POST",
    body: form,
  });
  const data = (await res.json().catch(() => null)) as ImageKitUploadResponse | null;
  if (!res.ok || !data?.url) {
    throw new Error(
      data?.message || data?.help || `ImageKit upload failed (${res.status}).`
    );
  }

  // Delivery URL with transformations; the stored file stays untouched.
  const separator = data.url.includes("?") ? "&" : "?";
  return `${data.url}${separator}tr=w-1200,q-82,f-auto`;
}
