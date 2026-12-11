"use client";
import { useState } from "react";
import Link from "next/link";
import { Banknote, Heart, Minus, Plus, RotateCcw, ShieldCheck, ShoppingCart, Truck } from "./icons";
import { useShop } from "@/lib/store";
import { taka } from "@/lib/types";
import ProductCard from "@/components/ProductCard";
import ProductReviews from "@/components/ProductReviews";
import ProductContactButtons from "@/components/ProductContactButtons";
import { categoryHref } from "@/lib/site";
import { imgSrc, onImgError } from "@/lib/img-fallback";
import { Reveal, fadeUp, motion, stagger } from "@/components/motion";
import { IconTip } from "@/components/ui/tooltip";

export default function ProductDetail({ slug }: { slug: string }) {
  const id = decodeURIComponent(slug);
  const { products, productsLoading, addToCart, wishlist, toggleWishlist } = useShop();
  const product = /^[a-z0-9-]{1,120}$/i.test(id) ? products.find((p) => p.slug === id || p.id === id) : undefined;
  const [size, setSize] = useState("");
  const [qty, setQty] = useState(1);

  if (productsLoading) return <p className="py-24 text-center text-ink/50">Loading…</p>;
  if (!product) return (
    <div className="py-24 text-center">
      <p className="font-display text-xl font-extrabold">Product not found</p>
      <Link href="/shop" className="mt-4 inline-block rounded-xl bg-brand px-5 py-2.5 font-bold text-white">Back to Shop</Link>
    </div>
  );

  const off = product.oldPrice ? Math.round((1 - product.price / product.oldPrice) * 100) : 0;
  const sameCat = products.filter((p) => p.category === product.category && p.id !== product.id);
  const related = (sameCat.length >= 2 ? sameCat : products.filter((p) => p.id !== product.id)).slice(0, 4);
  const wished = wishlist.includes(product.id);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:py-14">
      <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-sm text-ink/50">
        <Link href="/" className="transition hover:text-brand">Home</Link> /{" "}
        <Link href={categoryHref(product.category)} className="transition hover:text-brand">{product.category}</Link> /{" "}
        <span className="font-medium text-ink">{product.team}</span>
      </motion.p>

      <div className="mt-6 grid gap-10 lg:gap-14 lg:grid-cols-2">
        <motion.div
          initial={{ opacity: 0, y: 26 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          className="group relative overflow-hidden rounded-3xl border border-black/[0.06] bg-[#eceae4] shadow-card lg:min-h-[660px]"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={imgSrc(product.image)} onError={onImgError} alt={product.name}
            className="aspect-square w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04] lg:absolute lg:inset-0 lg:aspect-auto lg:h-full" />
          {off > 0 && (
            <span className="absolute left-4 top-4 rounded-full bg-accent px-3 py-1 text-sm font-extrabold text-white shadow">
              SAVE {off}%
            </span>
          )}
          {product.badge && (
            <span className="absolute bottom-4 left-4 rounded-full bg-brand px-3 py-1 text-xs font-bold text-white shadow">
              {product.badge}
            </span>
          )}
        </motion.div>

        <motion.div variants={stagger} initial="hidden" animate="show">
          <motion.span variants={fadeUp} className="text-xs font-extrabold uppercase tracking-[0.2em] text-accent">
            {product.category}
          </motion.span>
          <motion.h1 variants={fadeUp} className="mt-2 font-display text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">
            {product.name}
          </motion.h1>
          <motion.p variants={fadeUp} className="mt-3 text-sm">
            <span className={product.stock > 0 ? "font-bold text-brand" : "font-bold text-accent"}>
              {product.stock > 0 ? `In stock (${product.stock} left)` : "Out of stock"}
            </span>
          </motion.p>
          <motion.div variants={fadeUp} className="mt-5 flex items-baseline gap-3">
            <span className="font-display text-4xl font-black text-brand">{taka(product.price)}</span>
            {product.oldPrice && <span className="text-lg text-ink/40 line-through">{taka(product.oldPrice)}</span>}
            {off > 0 && <span className="rounded-full bg-red-50 px-2.5 py-1 text-xs font-extrabold text-accent">You save {taka((product.oldPrice ?? 0) - product.price)}</span>}
          </motion.div>
          <motion.p variants={fadeUp} className="mt-4 leading-relaxed text-ink/75">{product.description}</motion.p>

          <motion.div variants={fadeUp}>
            <p className="mt-7 font-bold">Select Size</p>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {product.sizes.map((s) => (
                <motion.button key={s} whileTap={{ scale: 0.93 }} onClick={() => setSize(s)}
                  className={`min-w-14 rounded-xl border px-4 py-2.5 font-bold transition-colors duration-200 ${(size || product.sizes[1] || product.sizes[0]) === s ? "border-brand bg-brand text-white shadow" : "border-black/15 bg-white hover:border-brand hover:text-brand"}`}>
                  {s}
                </motion.button>
              ))}
            </div>
            <p className="mt-2 text-xs text-ink/50">Size guide: M (Chest 38&quot;) · L (40&quot;) · XL (42&quot;) · XXL (44&quot;) — slim athletic fit, size up for relaxed.</p>
          </motion.div>

          <motion.div variants={fadeUp} className="mt-7 flex flex-wrap items-center gap-3">
            <div className="flex items-center rounded-xl border border-black/15 bg-white">
              <IconTip label="Decrease quantity">
                <button className="px-3 py-3 transition hover:text-brand" onClick={() => setQty(Math.max(1, qty - 1))} aria-label="Decrease quantity"><Minus size={16} aria-hidden /></button>
              </IconTip>
              <span className="w-9 text-center font-bold">{qty}</span>
              <IconTip label="Increase quantity">
                <button className="px-3 py-3 transition hover:text-brand" onClick={() => setQty(qty + 1)} aria-label="Increase quantity"><Plus size={16} aria-hidden /></button>
              </IconTip>
            </div>
            <motion.button whileHover={{ scale: 1.015 }} whileTap={{ scale: 0.97 }}
              onClick={() => addToCart(product.id, size || product.sizes[1] || product.sizes[0] || "L", qty)} disabled={product.stock === 0}
              className="flex min-w-0 max-w-full flex-1 flex-wrap items-center justify-center gap-2 break-words rounded-xl bg-accent px-4 py-3.5 text-center text-sm font-bold leading-snug text-white shadow transition-colors hover:bg-accent-dark disabled:opacity-50 sm:px-6 sm:text-base">
              <ShoppingCart size={19} /> Add to Cart — {taka(product.price * qty)}
            </motion.button>
            <IconTip label={wished ? "Remove from wishlist" : "Save to wishlist"}>
              <motion.button whileTap={{ scale: 0.88 }} onClick={() => toggleWishlist(product.id)}
                aria-label={wished ? "Remove from wishlist" : "Save to wishlist"} aria-pressed={wished}
                className="rounded-xl border border-black/15 bg-white p-3.5 transition hover:border-accent">
                <Heart size={19} aria-hidden className={wished ? "fill-accent text-accent" : ""} />
              </motion.button>
            </IconTip>
          </motion.div>

          <motion.div variants={fadeUp}>
            <ProductContactButtons product={product} className="mt-4" />
          </motion.div>

          <motion.div variants={fadeUp} className="mt-8 grid gap-3.5 rounded-2xl border border-black/[0.06] bg-white p-5 text-sm shadow-card sm:grid-cols-2">
            <span className="flex items-center gap-2.5"><Truck size={18} className="shrink-0 text-brand" /> Delivery 2–4 days, all over BD</span>
            <span className="flex items-center gap-2.5"><Banknote size={18} className="shrink-0 text-brand" /> Cash on delivery / bKash</span>
            <span className="flex items-center gap-2.5"><RotateCcw size={18} className="shrink-0 text-brand" /> 7-day size exchange</span>
            <span className="flex items-center gap-2.5"><ShieldCheck size={18} className="shrink-0 text-brand" /> Checked before dispatch</span>
          </motion.div>
        </motion.div>
      </div>

      <ProductReviews productId={product.id} />

      {related.length > 0 && (
        <section className="mt-20">
          <Reveal>
            <p className="text-xs font-extrabold uppercase tracking-[0.22em] text-accent">Keep Browsing</p>
            <h2 className="mt-1.5 font-display text-3xl font-extrabold tracking-tight">You May Also Like</h2>
          </Reveal>
          <div className="mt-8 grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-3 xl:grid-cols-4">
            {related.map((p, i) => <ProductCard key={p.id} product={p} index={i} />)}
          </div>
        </section>
      )}
    </div>
  );
}
