"use client";
import { useState } from "react";
import Link from "next/link";
import { Heart, ShoppingCart } from "./icons";
import type { Product } from "@/lib/types";
import { taka } from "@/lib/types";
import { useShop } from "@/lib/store";
import {
  Dialog, DialogContent, DialogDescription, DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { imgSrc, onImgError } from "@/lib/img-fallback";
import { IconTip } from "@/components/ui/tooltip";
import ProductContactButtons from "@/components/ProductContactButtons";

/** Customer-facing quick-view modal (shadcn Dialog) from the product card. */
export default function QuickViewDialog({
  product,
  open,
  onOpenChange,
}: {
  product: Product;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { addToCart, wishlist, toggleWishlist } = useShop();
  const [size, setSize] = useState(product.sizes[1] ?? product.sizes[0] ?? "L");
  const wished = wishlist.includes(product.id);
  const off = product.oldPrice ? Math.round((1 - product.price / product.oldPrice) * 100) : 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl p-0 sm:p-0">
        <div className="grid sm:grid-cols-2">
          <div className="relative bg-[#eceae4]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={imgSrc(product.image)}
              onError={onImgError}
              alt={product.name}
              className="aspect-square h-full w-full object-cover sm:rounded-l-3xl"
            />
            {off > 0 && (
              <span className="absolute left-3 top-3 rounded-full bg-accent px-2.5 py-1 text-[11px] font-extrabold tracking-wide text-white shadow">
                SAVE {off}%
              </span>
            )}
          </div>
          <div className="flex flex-col gap-3 p-6">
            <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-brand">
              {product.category}
            </span>
            <DialogTitle className="pr-8 text-xl leading-snug">{product.name}</DialogTitle>
            <DialogDescription className="line-clamp-3">
              {product.description || "Premium player-version jersey. Cash on delivery all over Bangladesh."}
            </DialogDescription>
            <span className={`text-xs font-semibold ${product.stock > 0 ? "text-brand" : "text-accent"}`}>
              {product.stock > 0 ? `In stock · ${product.stock} available` : "Out of stock"}
            </span>
            <div className="flex items-baseline gap-2">
              <span className="font-display text-2xl font-extrabold text-brand">{taka(product.price)}</span>
              {product.oldPrice && (
                <span className="text-sm text-ink/40 line-through">{taka(product.oldPrice)}</span>
              )}
            </div>
            <div>
              <p className="mb-2 text-sm font-semibold">Size</p>
              <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Choose size">
                {product.sizes.map((s) => (
                  <button
                    key={s}
                    type="button"
                    role="radio"
                    aria-checked={size === s}
                    onClick={() => setSize(s)}
                    className={cn(
                      "min-w-11 rounded-lg border px-3 py-2 text-sm font-bold transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand/25",
                      size === s
                        ? "border-brand bg-brand text-white"
                        : "border-black/15 bg-white hover:border-brand hover:text-brand"
                    )}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
            <div className="mt-auto flex gap-2 pt-2">
              <Button
                className="flex-1"
                size="lg"
                disabled={product.stock === 0}
                onClick={() => {
                  addToCart(product.id, size);
                  onOpenChange(false);
                }}
              >
                <ShoppingCart size={16} aria-hidden /> Add to Cart
              </Button>
              <IconTip label={wished ? "Remove from wishlist" : "Save to wishlist"}>
                <Button
                  variant="outline"
                  size="icon"
                  className="h-11 w-11 shrink-0"
                  aria-label={wished ? "Remove from wishlist" : "Save to wishlist"}
                  aria-pressed={wished}
                  onClick={() => toggleWishlist(product.id)}
                >
                  <Heart size={17} className={wished ? "fill-accent text-accent" : ""} aria-hidden />
                </Button>
              </IconTip>
            </div>
            <ProductContactButtons product={product} />
            <Link
              href={`/product/${product.slug}`}
              onClick={() => onOpenChange(false)}
              className="text-center text-sm font-semibold text-brand hover:underline"
            >
              View full details →
            </Link>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
