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
  adminEmail: (process.env.NEXT_PUBLIC_ADMIN_EMAIL || "ausiaam83@gmail.com").trim().toLowerCase(),
  // TODO Siam: replace with the real shop phone / email / address.
  phone: "+880 1XXX-XXXXXX",
  phoneHref: "tel:+8801XXXXXXXXX",
  email: "hello@jrsportswear.example",
  address: "Bangladesh — delivery all over the country",
  delivery: { insideDhaka: 60, outsideDhaka: 120, days: "2–4 working days" },
  announcement: "Cash on delivery all over Bangladesh",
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
  { label: "Track Order", href: "/track" },
];
