import type { Metadata } from "next";
import { createClient } from "@supabase/supabase-js";
import ProductDetail from "@/components/ProductDetail";
import { site } from "@/lib/site";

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
  };
  if (!/^[a-z0-9-]{1,120}$/i.test(slug)) return fallback;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) return fallback;
  try {
    const sb = createClient(url, anonKey);
    const { data } = await sb
      .from("products")
      .select("name, description, image_url, price")
      .or(`slug.eq.${slug},id.eq.${slug}`)
      .maybeSingle();
    if (!data) return fallback;
    const title = `${data.name} | ${site.name}`;
    const description =
      data.description ||
      `${data.name} — Tk ${Number(data.price).toLocaleString("en-IN")} at ${site.name}. Cash on delivery all over Bangladesh.`;
    return {
      title,
      description,
      openGraph: {
        title,
        description,
        type: "website",
        images: data.image_url ? [{ url: data.image_url }] : undefined,
      },
    };
  } catch {
    return fallback;
  }
}

export default function ProductPage({ params }: { params: { slug: string } }) {
  return <ProductDetail slug={params.slug} />;
}
