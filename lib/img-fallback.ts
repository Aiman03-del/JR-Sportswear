// Broken product-photo fallback. Some DB rows point at files that no
// longer exist (e.g. an old /images/hero-jersey.jpg); swap in the hero
// image instead of showing a broken-image icon. Fix the row's
// image_url in Admin > Products when you spot one.
export const FALLBACK_IMAGE = "/images/hero.jpg";

/** src helper: empty/missing URL -> fallback. */
export const imgSrc = (src: string | null | undefined): string =>
  src && src.trim() ? src : FALLBACK_IMAGE;

/** onError handler for <img>: swap to fallback once (no error loop). */
export function onImgError(e: { currentTarget: HTMLImageElement }): void {
  const img = e.currentTarget;
  if (!img.src.endsWith(FALLBACK_IMAGE)) img.src = FALLBACK_IMAGE;
}
