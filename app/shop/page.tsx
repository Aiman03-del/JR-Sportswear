import type { Metadata } from "next";
import { Suspense } from "react";
import ProductGrid, { PageHead } from "@/components/ProductGrid";

export const metadata: Metadata = {
  title: "Shop All Jerseys | JR Sportswear",
  description:
    "Shop all premium football jerseys and shorts at JR Sportswear — club, national team and retro kits with cash on delivery all over Bangladesh.",
  alternates: { canonical: "/shop" },
  openGraph: { url: "/shop" },
};

export default function ShopPage() {
  return (
    <div className="mx-auto w-full min-w-0 max-w-7xl px-4 pb-28 pt-12 sm:px-6 sm:pb-32 sm:pt-16">
      <PageHead
        eyebrow="The Collection"
        title="Shop Jerseys"
        note="Player-version quality · prices in BDT · cash on delivery."
      />
      <div className="mt-10">
        <Suspense fallback={<p className="py-16 text-center text-ink/50">Loading shop…</p>}>
          <ProductGrid />
        </Suspense>
      </div>
    </div>
  );
}
