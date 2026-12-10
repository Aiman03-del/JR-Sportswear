"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowRight, PackageOpen, Search } from "lucide-react";
import { useShop } from "@/lib/store";
import { CATEGORIES } from "@/lib/site";
import ProductCard from "./ProductCard";
import { Reveal, motion } from "./motion";

/**
 * Shared product listing used by /shop, /category/[slug] and /wishlist.
 * Search/sort live in query params (?q=&sort=); category is a real route.
 */
export default function ProductGrid({
  fixedCategory,
  wishlistOnly = false,
  showCategoryTabs = true,
}: {
  fixedCategory?: string;
  wishlistOnly?: boolean;
  showCategoryTabs?: boolean;
}) {
  const { products, productsLoading, productsError, wishlist } = useShop();
  const params = useSearchParams();
  const urlQ = params.get("q") ?? "";
  const urlSort = params.get("sort") ?? "featured";
  const [q, setQ] = useState("");
  const [sort, setSort] = useState(urlSort);

  const effectiveQ = (q || urlQ).toLowerCase();

  const list = useMemo(() => {
    let items = products.filter(
      (p) =>
        (!fixedCategory || p.category === fixedCategory) &&
        (!wishlistOnly || wishlist.includes(p.id)) &&
        (p.name + " " + p.team + " " + p.category).toLowerCase().includes(effectiveQ)
    );
    if (sort === "price-low") items = [...items].sort((a, b) => a.price - b.price);
    if (sort === "price-high") items = [...items].sort((a, b) => b.price - a.price);
    if (sort === "newest")
      items = [...items].sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""));
    return items;
  }, [products, fixedCategory, effectiveQ, sort, wishlistOnly, wishlist]);

  const tabs = [{ name: "All", href: "/shop" }, ...CATEGORIES.map((c) => ({ name: c.name, href: `/category/${c.slug}` }))];

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        {showCategoryTabs ? (
          <div className="flex flex-wrap gap-2">
            {tabs.map((t) => {
              const active = fixedCategory ? t.name === fixedCategory : t.name === "All";
              return (
                <Link
                  key={t.href}
                  href={t.href}
                  className={`rounded-full px-5 py-2.5 text-sm font-bold transition-colors duration-300 ${
                    active
                      ? "bg-brand text-white shadow"
                      : "border border-black/10 bg-white hover:border-brand hover:text-brand"
                  }`}
                >
                  {t.name}
                </Link>
              );
            })}
          </div>
        ) : (
          <span className="text-sm font-medium text-ink/55">
            {list.length} item{list.length !== 1 ? "s" : ""}
          </span>
        )}
        <div className="flex flex-wrap gap-2">
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink/40" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search team or jersey…"
              aria-label="Search products"
              className="rounded-full border border-black/10 bg-white py-2.5 pl-9 pr-4 text-sm shadow-card outline-none transition focus:border-brand"
            />
          </div>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            aria-label="Sort products"
            className="rounded-full border border-black/10 bg-white px-4 py-2.5 text-sm font-medium shadow-card outline-none transition focus:border-brand"
          >
            <option value="featured">Sort: Featured</option>
            <option value="price-low">Price: Low to High</option>
            <option value="price-high">Price: High to Low</option>
            <option value="newest">Newest First</option>
          </select>
        </div>
      </div>

      {productsLoading ? (
        <div className="grid grid-cols-2 gap-4 py-8 sm:gap-5 md:grid-cols-3 xl:grid-cols-4" aria-label="Loading products">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="animate-pulse overflow-hidden rounded-2xl border border-black/[0.06] bg-white">
              <div className="aspect-square bg-black/[0.06]" />
              <div className="space-y-2.5 p-4">
                <div className="h-3 w-1/3 rounded bg-black/[0.08]" />
                <div className="h-4 w-5/6 rounded bg-black/[0.08]" />
                <div className="h-9 rounded-xl bg-black/[0.08]" />
              </div>
            </div>
          ))}
        </div>
      ) : productsError ? (
        <p className="mx-auto my-10 max-w-lg rounded-2xl bg-red-50 px-6 py-8 text-center text-sm font-medium text-accent">
          Products could not be loaded right now. Please refresh the page in a moment.
        </p>
      ) : list.length === 0 ? (
        <Reveal className="mx-auto my-10 max-w-lg rounded-3xl border border-dashed border-black/15 bg-white px-6 py-14 text-center shadow-card">
          <PackageOpen size={44} className="mx-auto text-brand/50" />
          <p className="mt-4 font-display text-xl font-extrabold">
            {wishlistOnly
              ? "Your wishlist is empty"
              : products.length === 0
                ? "No products yet"
                : fixedCategory
                  ? `No ${fixedCategory} yet`
                  : "No jerseys found"}
          </p>
          <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-ink/60">
            {wishlistOnly
              ? "Tap the heart on any jersey to save it here for later."
              : products.length === 0
                ? "New jerseys are coming soon. Check back shortly — the collection is being stocked."
                : "Try another search or category."}
          </p>
          <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }} className="mt-6 inline-block">
            <Link
              href={wishlistOnly || fixedCategory ? "/shop" : "/contact"}
              className="inline-flex items-center gap-2 rounded-xl bg-brand px-6 py-3 text-sm font-bold text-white transition hover:bg-brand-dark"
            >
              {wishlistOnly || fixedCategory ? "Browse All Jerseys" : "Contact Us"} <ArrowRight size={16} />
            </Link>
          </motion.div>
        </Reveal>
      ) : (
        <div className="mt-8 grid grid-cols-2 gap-4 sm:gap-5 md:grid-cols-3 xl:grid-cols-4">
          {list.map((p, i) => (
            <ProductCard key={p.id} product={p} index={i} />
          ))}
        </div>
      )}
    </div>
  );
}

export function PageHead({
  eyebrow,
  title,
  note,
}: {
  eyebrow: string;
  title: string;
  note?: string;
}) {
  return (
    <Reveal>
      <p className="text-xs font-extrabold uppercase tracking-[0.22em] text-accent">{eyebrow}</p>
      <h1 className="mt-1.5 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">{title}</h1>
      {note && <p className="mt-2 max-w-xl text-sm text-ink/60">{note}</p>}
    </Reveal>
  );
}
