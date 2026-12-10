import type { Metadata } from "next";
import Link from "next/link";
import { PackageSearch, ShoppingBag } from "../components/icons";

export const metadata: Metadata = {
  title: "Page Not Found | JR Sportswear",
  description: "This page does not exist. Browse the JR Sportswear jersey collection instead.",
};

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <p className="font-display text-7xl font-black tracking-tight text-brand">404</p>
      <h1 className="mt-3 font-display text-2xl font-extrabold tracking-tight">Page not found</h1>
      <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-ink/60">
        The page or jersey you are looking for does not exist or may have moved.
      </p>
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        <Link href="/shop" className="flex items-center gap-2 rounded-xl bg-brand px-5 py-3 font-bold text-white transition hover:bg-brand-dark">
          <ShoppingBag size={17} /> Shop Jerseys
        </Link>
        <Link href="/" className="rounded-xl border border-black/20 bg-white px-5 py-3 font-semibold">
          Back Home
        </Link>
        <Link href="/track" className="flex items-center gap-2 rounded-xl border border-black/20 bg-white px-5 py-3 font-semibold">
          <PackageSearch size={17} /> Track Order
        </Link>
      </div>
    </div>
  );
}
