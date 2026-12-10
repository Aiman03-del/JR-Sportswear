import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import ProductGrid, { PageHead } from "@/components/ProductGrid";
import { CATEGORIES, categoryBySlug } from "@/lib/site";

export function generateStaticParams() {
  return CATEGORIES.map((c) => ({ slug: c.slug }));
}

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const cat = categoryBySlug(params.slug);
  if (!cat) return { title: "Category Not Found | JR Sportswear" };
  return {
    title: `${cat.name} | JR Sportswear`,
    description: `${cat.note}. Shop ${cat.name.toLowerCase()} at JR Sportswear with cash on delivery all over Bangladesh.`,
  };
}

export default function CategoryPage({ params }: { params: { slug: string } }) {
  const cat = categoryBySlug(params.slug);
  if (!cat) notFound();
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:py-16">
      <PageHead eyebrow="Category" title={cat.name} note={cat.note} />
      <div className="mt-10">
        <Suspense fallback={<p className="py-16 text-center text-ink/50">Loading…</p>}>
          <ProductGrid fixedCategory={cat.name} />
        </Suspense>
      </div>
    </div>
  );
}
