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
import { IconTip } from "@/components/ui/tooltip";
import { announceOverlay, useCloseOnOtherOverlay } from "@/lib/overlay";

export default function ProductCard({ product, index = 0 }: { product: Product; index?: number }) {
  const { addToCart, wishlist, toggleWishlist } = useShop();
  const off = product.oldPrice ? Math.round((1 - product.price / product.oldPrice) * 100) : 0;
  const wished = wishlist.includes(product.id);
  const [quickOpen, setQuickOpen] = useState(false);
  useCloseOnOtherOverlay("quick-view", () => setQuickOpen(false));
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
        <IconTip label={wished ? "Remove from wishlist" : "Save to wishlist"} side="left">
          <motion.button
            whileTap={{ scale: 0.85 }}
            onClick={() => toggleWishlist(product.id)}
            aria-label={wished ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
            aria-pressed={wished}
            className="absolute right-3 top-3 rounded-full bg-white/95 p-2 shadow transition hover:scale-110"
          >
            <Heart size={17} aria-hidden className={wished ? "fill-accent text-accent" : "text-ink/55"} />
          </motion.button>
        </IconTip>
        <IconTip label="Quick view" side="left">
          <button
            type="button"
            onClick={() => { announceOverlay("quick-view"); setQuickOpen(true); }}
            aria-label={`Quick view ${product.name}`}
            className="absolute bottom-3 right-3 rounded-full bg-ink/85 p-2.5 text-white backdrop-blur transition-all duration-300 hover:bg-ink focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand/30 md:translate-y-2 md:opacity-0 md:group-hover:translate-y-0 md:group-hover:opacity-100 md:focus-visible:translate-y-0 md:focus-visible:opacity-100"
          >
            <Eye size={16} aria-hidden />
          </button>
        </IconTip>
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
        <div className="mt-auto flex items-center gap-2 pt-2">
          <span className="flex min-w-0 flex-wrap items-baseline gap-x-2">
            <span className="font-display text-xl font-black italic text-ink">{taka(product.price)}</span>
            {product.oldPrice && <span className="text-sm text-ink/40 line-through">{taka(product.oldPrice)}</span>}
          </span>
          <IconTip label={product.stock === 0 ? "Out of stock" : "Add to cart"}>
            <motion.button
              whileHover={{ scale: 1.06 }}
              whileTap={{ scale: 0.94 }}
              onClick={() => addToCart(product.id, product.sizes[1] ?? product.sizes[0] ?? "L")}
              disabled={product.stock === 0}
              aria-label={`Add ${product.name} to cart`}
              className="ml-auto shrink-0 rounded-xl bg-brand p-2.5 text-white shadow transition-colors hover:bg-brand-dark focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand/30 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <ShoppingCart size={18} aria-hidden />
            </motion.button>
          </IconTip>
        </div>
      </div>
      <QuickViewDialog product={product} open={quickOpen} onOpenChange={(v) => { if (v) announceOverlay("quick-view"); setQuickOpen(v); }} />
    </motion.article>
  );
}
