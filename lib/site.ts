// ---------------------------------------------------------------------------
// JR Sportswear — central site config.
// Siam: edit brand/contact/category info HERE only; header, footer, static
// pages, metadata and sitemap all read from this file.
// ---------------------------------------------------------------------------

export const site = {
  name: "JR Sportswear",
  tagline: "Premium jerseys, honest prices",
  description:
    "Shop premium club, national team, retro football jerseys and shorts in Bangladesh. Cash on delivery, bKash payment, delivery all over the country.",
  url: process.env.NEXT_PUBLIC_SITE_URL || "https://jr-sportswear.vercel.app",
  // The one admin account. Keep in sync with is_admin() in supabase/schema.sql.
  // Admin accounts (comma-separated env overrides; both owners by default).
  adminEmails: (
    process.env.NEXT_PUBLIC_ADMIN_EMAILS ||
    process.env.NEXT_PUBLIC_ADMIN_EMAIL ||
    "ausiaam83@gmail.com,jahidrana717@gmail.com"
  )
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean),
  adminEmail: (
    process.env.NEXT_PUBLIC_ADMIN_EMAILS ||
    process.env.NEXT_PUBLIC_ADMIN_EMAIL ||
    "ausiaam83@gmail.com"
  )
    .split(",")[0]
    .trim()
    .toLowerCase(),
  // TODO Siam: replace with the real shop phone / email / address.
  phone: "", // real number comes from admin Settings (site_settings)
  phoneHref: "",
  email: "",
  address: "Bangladesh — delivery all over the country",
  delivery: { insideDhaka: 60, outsideDhaka: 120, days: "2–4 working days" },
  announcement: "Cash on delivery all over Bangladesh",
  // Custom jersey pricing — edit HERE (BDT). Name+number printing included.
  customJersey: { basePrice: 850, logoPrice: 150, deliveryDays: "5–7 working days" },
  // Referral discount — edit HERE for display copy. The actual coupon
  // values live in supabase/delta-referral.sql (claim_referral +
  // reward_referrer_on_order); change both together.
  // Friend gets a welcome coupon at signup; referrer's reward coupon is
  // created only after the friend places their first order.
  referral: { discountPercent: 10, minOrder: 500, validDays: 30 },
  logoUrl: "",
  social: {
    facebook: "",
    instagram: "",
    youtube: "",
    tiktok: "",
  },
} as const;

export interface CategoryDef {
  /** Value stored on products.category in Supabase */
  name: string;
  /** Custom URL slug: /category/<slug> */
  slug: string;
  note: string;
  image: string;
}

export const CATEGORIES: CategoryDef[] = [
  { name: "Club Jerseys", slug: "club-jerseys", note: "Your favourite club kits", image: "/images/real-madrid-home.jpg" },
  { name: "National Team", slug: "national-team", note: "Country colours, matchday pride", image: "/images/bangladesh-home.jpg" },
  { name: "Retro", slug: "retro", note: "Timeless classics for collectors", image: "/images/ac-milan-retro.jpg" },
  { name: "Shorts", slug: "shorts", note: "Match shorts to complete the kit", image: "/images/hero.jpg" },
];

export const categoryBySlug = (slug: string): CategoryDef | undefined =>
  CATEGORIES.find((c) => c.slug === slug);

export const categorySlug = (name: string): string =>
  CATEGORIES.find((c) => c.name === name)?.slug ??
  name.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

export const categoryHref = (name: string) => `/category/${categorySlug(name)}`;

export const NAV = [
  { label: "Home", href: "/" },
  { label: "Shop All", href: "/shop" },
  ...CATEGORIES.slice(0, 3).map((c) => ({ label: c.name, href: `/category/${c.slug}` })),
  { label: "Custom Jersey", href: "/custom-jersey" },
  { label: "Track Order", href: "/track" },
];

/** True when the email belongs to a store admin account. */
export function isAdminEmail(email?: string | null): boolean {
  return Boolean(email && site.adminEmails.includes(email.trim().toLowerCase()));
}
