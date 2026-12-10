"use client";
import Link from "next/link";
import { Eye, Heart, ShoppingCart, Star } from "lucide-react";
import type { Product } from "@/lib/types";
import { taka } from "@/lib/types";
import { useShop } from "@/lib/store";
import { motion, fadeUp } from "./motion";

export default function ProductCard({ product, index = 0 }: { product: Product; index?: number }) {
  const { addToCart, wishlist, toggleWishlist } = useShop();
  const off = product.oldPrice ? Math.round((1 - product.price / product.oldPrice) * 100) : 0;
  const wished = wishlist.includes(product.id);
  return (
    <motion.article
      variants={fadeUp}
      custom={index % 4}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, margin: "-40px" }}
      whileHover={{ y: -6 }}
      transition={{ type: "spring", stiffness: 300, damping: 24 }}
      className="group flex flex-col overflow-hidden rounded-2xl border border-black/[0.07] bg-white shadow-card transition-shadow duration-300 hover:shadow-lift"
    >
      <div className="relative overflow-hidden bg-[#eceae4]">
        <Link href={`/product/${product.id}`} aria-label={product.name}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={product.image}
            alt={product.name}
            loading="lazy"
            className="aspect-square w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.06]"
          />
        </Link>
        {off > 0 && (
          <span className="absolute left-3 top-3 rounded-full bg-accent px-2.5 py-1 text-[11px] font-extrabold tracking-wide text-white shadow">
            SAVE {off}%
          </span>
        )}
        {product.badge && (
          <span className="absolute bottom-3 left-3 rounded-full bg-brand px-2.5 py-1 text-[11px] font-bold tracking-wide text-white shadow">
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
        <Link
          href={`/product/${product.id}`}
          className="absolute bottom-3 right-3 hidden translate-y-2 items-center gap-1.5 rounded-full bg-ink/85 px-3 py-1.5 text-xs font-semibold text-white opacity-0 backdrop-blur transition-all duration-300 hover:bg-ink group-hover:translate-y-0 group-hover:opacity-100 md:flex"
        >
          <Eye size={14} /> Quick view
        </Link>
      </div>
      <div className="flex flex-1 flex-col gap-1 p-4">
        <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-brand">{product.category}</span>
        <Link
          href={`/product/${product.id}`}
          className="line-clamp-2 min-h-[2.6em] text-sm font-semibold leading-snug transition-colors hover:text-brand"
        >
          {product.name}
        </Link>
        <span className="flex items-center gap-1 text-xs text-ink/55">
          <Star size={13} className="fill-amber-400 text-amber-400" />
          <b className="text-ink">{product.rating.toFixed(1)}</b> ({product.reviews} reviews)
          <span className="ml-1 text-brand">· In stock</span>
        </span>
        <div className="mt-auto flex items-baseline gap-2 pt-2">
          <span className="font-display text-xl font-extrabold text-brand">{taka(product.price)}</span>
          {product.oldPrice && <span className="text-sm text-ink/40 line-through">{taka(product.oldPrice)}</span>}
        </div>
        <motion.button
          whileHover={{ scale: 1.015 }}
          whileTap={{ scale: 0.97 }}
          onClick={() => addToCart(product.id, "L")}
          className="mt-2.5 flex items-center justify-center gap-2 rounded-xl bg-brand py-2.5 text-sm font-bold text-white transition-colors hover:bg-brand-dark"
        >
          <ShoppingCart size={16} /> Add to Cart
        </motion.button>
      </div>
    </motion.article>
  );
}
