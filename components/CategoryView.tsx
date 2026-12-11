"use client";
import { Suspense } from "react";
import Link from "next/link";
import ProductGrid, { PageHead } from "@/components/ProductGrid";
import { useCategories } from "@/lib/use-categories";

// Category page body: resolves the slug against database categories
// (built-in defaults until the categories table exists), so new
// categories added in Admin work without a code change.
export default function CategoryView({ slug }: { slug: string }) {
  const categories = useCategories();
  const cat = categories.find((c) => c.slug === slug);
  if (!cat) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        <h1 className="font-display text-3xl font-extrabold">Category not found</h1>
        <p className="mt-3 text-ink/60">This category may have been removed or renamed.</p>
        <Link href="/shop" className="mt-6 inline-flex rounded-xl bg-brand px-6 py-3 text-sm font-bold text-white transition hover:bg-brand-dark">
          Browse All Jerseys
        </Link>
      </div>
    );
  }
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:py-16">
      <PageHead eyebrow="Category" title={cat.name} note={cat.note || undefined} />
      <div className="mt-10">
        <Suspense fallback={<p className="py-16 text-center text-ink/50">Loading…</p>}>
          <ProductGrid fixedCategory={cat.name} />
        </Suspense>
      </div>
    </div>
  );
}
