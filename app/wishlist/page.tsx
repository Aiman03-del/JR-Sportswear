import type { Metadata } from "next";
import { Suspense } from "react";
import ProductGrid, { PageHead } from "@/components/ProductGrid";

export const metadata: Metadata = {
  title: "My Wishlist | JR Sportswear",
  description: "Jerseys you saved for later at JR Sportswear.",
  robots: { index: false },
};

export default function WishlistPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:py-14">
      <PageHead eyebrow="Saved for Later" title="My Wishlist" />
      <div className="mt-8">
        <Suspense fallback={<p className="py-16 text-center text-ink/50">Loading wishlist…</p>}>
          <ProductGrid wishlistOnly showCategoryTabs={false} />
        </Suspense>
      </div>
    </div>
  );
}
