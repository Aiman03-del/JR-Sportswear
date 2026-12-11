"use client";
import { useState } from "react";
import Link from "next/link";
import { Eye, Heart, ShoppingCart } from "./icons";
import type { Product } from "@/lib/types";
import { taka } from "@/lib/types";
import { useShop } from "@/lib/store";
import { motion, fadeUp } from "./motion";
import QuickViewDialog from "./QuickViewDialog";
import { imgSrc, onImgError } from "@/lib/img-fallback";

export default function ProductCard({ product, index = 0 }: { product: Product; index?: number }) {
  const { addToCart, wishlist, toggleWishlist } = useShop();
  const off = product.oldPrice ? Math.round((1 - product.price / product.oldPrice) * 100) : 0;
  const wished = wishlist.includes(product.id);
  const [quickOpen, setQuickOpen] = useState(false);
  const [imgLoaded, setImgLoaded] = useState(false);
  return (
    <motion.article
      variants={fadeUp}
      custom={index % 4}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, margin: "-40px" }}
      whileHover={{ y: -6, rotate: -0.4 }}
      transition={{ type: "spring", stiffness: 300, damping: 24 }}
      className="group flex flex-col overflow-hidden rounded-2xl border border-black/[0.07] bg-white shadow-card transition-shadow duration-300 hover:shadow-lift"
    >
      <div className="relative overflow-hidden bg-[#eef3f6]">
        <Link href={`/product/${product.slug}`} aria-label={product.name}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={imgSrc(product.image)}
            onError={onImgError}
            alt={product.name}
            loading="lazy"
            onLoad={() => setImgLoaded(true)}
            className={`aspect-square w-full object-cover transition duration-700 ease-out group-hover:scale-[1.06] ${imgLoaded ? "opacity-100" : "opacity-0"}`}
          />
          {!imgLoaded && (
            <span aria-hidden className="absolute inset-0 bg-[#eef3f6] motion-safe:animate-pulse" />
          )}
        </Link>
        {off > 0 && (
          <span className="absolute left-3 top-3 rounded-full bg-accent px-2.5 py-1 text-[11px] font-extrabold tracking-wide text-white shadow">
            SAVE {off}%
          </span>
        )}
        {product.badge && (
          <span className="absolute bottom-3 left-3 slash bg-gold px-3 py-1 text-[11px] font-extrabold uppercase italic tracking-wide text-ink shadow">
            {product.badge}
          </span>
        )}
        <motion.button
          whileTap={{ scale: 0.85 }}
          onClick={() => toggleWishlist(product.id)}
          aria-label="Toggle wishlist"
          className="absolute right-3 top-3 rounded-full bg-white/95 p-2 shadow transition hover:scale-110"
        >
          <Heart size={17} className={wished ? "fill-accent text-accent" : "text-ink/55"} />
        </motion.button>
        <button
          type="button"
          onClick={() => setQuickOpen(true)}
          aria-label={`Quick view ${product.name}`}
          className="absolute bottom-3 right-3 flex items-center gap-1.5 rounded-full bg-ink/85 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur transition-all duration-300 hover:bg-ink focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand/30 md:translate-y-2 md:opacity-0 md:group-hover:translate-y-0 md:group-hover:opacity-100"
        >
          <Eye size={14} /> Quick view
        </button>
      </div>
      <div className="flex flex-1 flex-col gap-1 p-4">
        <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-cyan-dark">{product.category}</span>
        <Link
          href={`/product/${product.slug}`}
          className="line-clamp-2 min-h-[2.6em] text-sm font-semibold leading-snug transition-colors hover:text-brand"
        >
          {product.name}
        </Link>
        <span className={`text-xs font-semibold ${product.stock > 0 ? "text-emerald-600" : "text-accent"}`}>
          {product.stock > 0 ? "In stock" : "Out of stock"}
        </span>
        <div className="mt-auto flex items-baseline gap-2 pt-2">
          <span className="font-display text-xl font-black italic text-ink">{taka(product.price)}</span>
          {product.oldPrice && <span className="text-sm text-ink/40 line-through">{taka(product.oldPrice)}</span>}
        </div>
        <motion.button
          whileHover={{ scale: 1.015 }}
          whileTap={{ scale: 0.97 }}
          onClick={() => addToCart(product.id, product.sizes[1] ?? product.sizes[0] ?? "L")}
          disabled={product.stock === 0}
          className="mt-2.5 flex items-center justify-center gap-2 rounded-xl bg-brand py-2.5 text-sm font-bold text-white transition-colors hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-50"
        >
          <ShoppingCart size={16} /> Add to Cart
        </motion.button>
      </div>
      <QuickViewDialog product={product} open={quickOpen} onOpenChange={setQuickOpen} />
    </motion.article>
  );
}
