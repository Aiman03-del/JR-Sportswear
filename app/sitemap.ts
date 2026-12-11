import type { MetadataRoute } from "next";
import { createClient } from "@supabase/supabase-js";
import { CATEGORIES, site } from "@/lib/site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = site.url.replace(/\/$/, "");
  const now = new Date();
  const routes: MetadataRoute.Sitemap = [
    { url: `${base}/`, lastModified: now, changeFrequency: "daily", priority: 1 },
    { url: `${base}/shop`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${base}/custom-jersey`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${base}/about`, lastModified: now, changeFrequency: "monthly", priority: 0.5 },
    { url: `${base}/contact`, lastModified: now, changeFrequency: "monthly", priority: 0.5 },
    { url: `${base}/faq`, lastModified: now, changeFrequency: "monthly", priority: 0.5 },
    { url: `${base}/shipping-and-returns`, lastModified: now, changeFrequency: "monthly", priority: 0.4 },
    { url: `${base}/privacy-policy`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
    { url: `${base}/terms`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
    { url: `${base}/track`, lastModified: now, changeFrequency: "monthly", priority: 0.4 },
  ];

  // Product pages from Supabase when configured (custom slugs).
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (url && anonKey) {
    try {
      const sb = createClient(url, anonKey);
      const { data: catData } = await sb.from("categories")
        .select("slug").eq("is_active", true).order("sort_order");
      const catSlugs = catData?.length ? catData.map((c) => c.slug) : CATEGORIES.map((c) => c.slug);
      for (const slug of catSlugs) {
        routes.push({ url: `${base}/category/${slug}`, lastModified: now, changeFrequency: "daily", priority: 0.8 });
      }
      const { data } = await sb.from("products").select("*");
      for (const p of data ?? []) {
        if (p.slug && p.is_active !== false) {
          routes.push({
            url: `${base}/product/${p.slug}`,
            lastModified: p.created_at ? new Date(p.created_at) : now,
            changeFrequency: "weekly",
            priority: 0.7,
          });
        }
      }
    } catch {
      // Sitemap still serves static routes without product entries.
    }
  }
  if (!routes.some((r) => r.url.includes("/category/"))) {
    for (const c of CATEGORIES) {
      routes.push({ url: `${base}/category/${c.slug}`, lastModified: now, changeFrequency: "daily", priority: 0.8 });
    }
  }
  return routes;
}
