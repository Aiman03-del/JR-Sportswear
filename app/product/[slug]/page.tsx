import type { Metadata } from "next";
import { createClient } from "@supabase/supabase-js";
import ProductDetail from "@/components/ProductDetail";
import { site } from "@/lib/site";

interface ProductRow {
  name: string;
  description: string | null;
  image_url: string | null;
  price: number;
  slug: string | null;
  stock: number | null;
  is_active: boolean | null;
}

/** Real product row from Supabase when configured; null otherwise. */
async function getProduct(slug: string): Promise<ProductRow | null> {
  if (!/^[a-z0-9-]{1,120}$/i.test(slug)) return null;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) return null;
  try {
    const sb = createClient(url, anonKey);
    const cols = "name, description, image_url, price, slug, stock, is_active";
    const bySlug = await sb.from("products").select(cols).eq("slug", slug).maybeSingle();
    if (bySlug.data) return bySlug.data as ProductRow;
    // Legacy links used the product id; only query it for uuid-shaped values.
    if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(slug)) {
      const byId = await sb.from("products").select(cols).eq("id", slug).maybeSingle();
      return (byId.data as ProductRow | null) ?? null;
    }
    return null;
  } catch {
    return null;
  }
}

/** Product metadata from Supabase when configured; safe fallback otherwise. */
export async function generateMetadata({
  params,
}: {
  params: { slug: string };
}): Promise<Metadata> {
  const slug = decodeURIComponent(params.slug);
  const fallback: Metadata = {
    title: `Jersey | ${site.name}`,
    description: site.description,
    alternates: { canonical: `/product/${slug}` },
  };
  const data = await getProduct(slug);
  if (!data) return fallback;
  const title = `${data.name} | ${site.name}`;
  const description =
    data.description ||
    `${data.name} — Tk ${Number(data.price).toLocaleString("en-IN")} at ${site.name}. Cash on delivery all over Bangladesh.`;
  const canonical = `/product/${data.slug || slug}`;
  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: site.name,
      type: "website",
      locale: "en_BD",
      images: data.image_url ? [{ url: data.image_url, alt: data.name }] : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: data.image_url ? [data.image_url] : undefined,
    },
  };
}

export default async function ProductPage({ params }: { params: { slug: string } }) {
  const slug = decodeURIComponent(params.slug);
  const data = await getProduct(slug);
  // Product structured data only from a real, active product row.
  const jsonLd =
    data && data.is_active !== false
      ? {
          "@context": "https://schema.org",
          "@type": "Product",
          name: data.name,
          description: data.description || undefined,
          image: data.image_url || undefined,
          sku: data.slug || slug,
          brand: { "@type": "Brand", name: site.name },
          offers: {
            "@type": "Offer",
            url: `${site.url.replace(/\/$/, "")}/product/${data.slug || slug}`,
            priceCurrency: "BDT",
            price: Number(data.price),
            // Only claim stock when the row says so; 0 may just be unset.
            ...(data.stock && data.stock > 0
              ? { availability: "https://schema.org/InStock" }
              : {}),
            seller: { "@type": "Organization", name: site.name },
          },
        }
      : null;
  return (
    <>
      {jsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      )}
      <ProductDetail slug={params.slug} />
    </>
  );
}
