"use client";
import Link from "next/link";
import { Minus, Plus, ShoppingBag, Trash2, Truck } from "../../components/icons";
import { useShop } from "@/lib/store";
import { taka } from "@/lib/types";
import { imgSrc, onImgError } from "@/lib/img-fallback";
import { useSiteSettings } from "@/lib/settings";
import { AnimatePresence, motion, EASE } from "@/components/motion";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { IconTip } from "@/components/ui/tooltip";

export default function CartPage() {
  const { cart, products, updateQty, removeFromCart, clearCart, cartTotal, ready } = useShop();
  const { settings } = useSiteSettings();

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:py-16">
      <h1 className="flex items-center gap-2.5 font-display text-3xl font-extrabold tracking-tight">
        <ShoppingBag className="text-brand" /> Your Cart
        {cart.length > 0 && (
          <span className="rounded-full bg-brand-light px-2.5 py-1 text-xs font-bold text-brand">
            {cart.reduce((s, c) => s + c.qty, 0)} items
          </span>
        )}
      </h1>

      {!ready ? (
        <p className="py-16 text-center text-ink/50">Loading cart…</p>
      ) : cart.length === 0 ? (
        <div className="mx-auto mb-24 mt-10 max-w-lg rounded-3xl border border-dashed border-black/15 bg-white px-4 py-14 text-center shadow-card sm:px-6">
          <ShoppingBag size={44} className="mx-auto text-brand/40" />
          <p className="mt-4 font-display text-xl font-extrabold">Your cart is empty</p>
          <p className="mt-2 text-sm text-ink/60">Your next favourite jersey is one tap away.</p>
          <Link href="/shop" className="mt-6 inline-block max-w-full break-words rounded-xl bg-brand px-5 py-3 text-center font-bold leading-snug text-white transition hover:bg-brand-dark sm:px-6">
            Shop Jerseys
          </Link>
        </div>
      ) : (
        <div className="mt-10 grid gap-8 lg:gap-10 lg:grid-cols-[1fr_340px]">
          <div>
            <AnimatePresence initial={false}>
              {cart.map((item) => {
                const found = products.find((x) => x.id === item.productId);
                const p = found ?? (item.custom ? { name: item.custom.name, price: item.custom.price, image: item.custom.image, slug: "" } : null);
                if (!p) return null;
                return (
                  <motion.div
                    key={item.productId + item.size}
                    layout
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, x: 40 }}
                    transition={{ duration: 0.3, ease: EASE }}
                    className="mb-3.5 flex gap-4 rounded-2xl border border-black/[0.07] bg-white p-4 shadow-card"
                  >
                    <Link href={p.slug ? `/product/${p.slug}` : "/custom-jersey"} className="shrink-0">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={imgSrc(p.image)} onError={onImgError} alt={p.name} className="h-24 w-24 rounded-xl object-cover" />
                    </Link>
                    <div className="min-w-0 flex-1">
                      <Link href={p.slug ? `/product/${p.slug}` : "/custom-jersey"} className="line-clamp-2 font-semibold leading-snug hover:text-brand">
                        {p.name}
                      </Link>
                      <p className="mt-0.5 text-xs text-ink/50">Size: {item.size} · {taka(p.price)} each</p>
                      {item.custom && <p className="mt-1 text-xs font-semibold text-accent">{item.custom.customization.summary}</p>}
                      <div className="mt-3 flex items-center justify-between">
                        <div className="flex items-center rounded-lg border border-black/10">
                          <IconTip label="Decrease quantity">
                            <button className="px-2.5 py-1.5 transition hover:text-brand" onClick={() => updateQty(item.productId, item.size, item.qty - 1)} aria-label="Decrease quantity"><Minus size={14} aria-hidden /></button>
                          </IconTip>
                          <span className="w-8 text-center text-sm font-bold">{item.qty}</span>
                          <IconTip label="Increase quantity">
                            <button className="px-2.5 py-1.5 transition hover:text-brand" onClick={() => updateQty(item.productId, item.size, item.qty + 1)} aria-label="Increase quantity"><Plus size={14} aria-hidden /></button>
                          </IconTip>
                        </div>
                        <span className="font-display text-lg font-extrabold text-brand">{taka(p.price * item.qty)}</span>
                      </div>
                    </div>
                    <IconTip label="Remove item" side="left">
                      <button onClick={() => removeFromCart(item.productId, item.size)} className="self-start text-ink/35 transition hover:text-accent" aria-label={`Remove ${p.name} from cart`}>
                        <Trash2 size={17} aria-hidden />
                      </button>
                    </IconTip>
                  </motion.div>
                );
              })}
            </AnimatePresence>
            <div className="mt-2 flex items-center justify-between">
              <Link href="/shop" className="text-sm font-semibold text-brand hover:underline">
                ← Continue shopping
              </Link>
              <AlertDialog>
                <AlertDialogTrigger className="text-sm font-semibold text-accent hover:underline">
                  Clear cart
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Clear your cart?</AlertDialogTitle>
                    <AlertDialogDescription>
                      All jerseys will be removed from your cart. This cannot be undone.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Keep my cart</AlertDialogCancel>
                    <AlertDialogAction onClick={() => clearCart()}>Clear cart</AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          </div>

          <aside className="h-fit rounded-2xl border border-black/[0.06] bg-white p-6 shadow-card">
            <h2 className="font-bold">Order Summary</h2>
            <p className="mt-3 flex items-center gap-2 text-xs font-medium text-ink/60">
              <Truck size={15} className="text-brand" />
              Delivery {taka(settings.deliveryInsideDhaka)} inside {settings.city} · {taka(settings.deliveryOutsideDhaka)} outside {settings.city} · {settings.deliveryDays} · Cash on delivery
            </p>
            <div className="mt-4 space-y-1.5 border-t pt-4 text-sm">
              <p className="flex justify-between"><span>Subtotal</span><span className="font-semibold">{taka(cartTotal)}</span></p>
              <p className="flex justify-between text-ink/60"><span>Delivery</span><span>Calculated at checkout</span></p>
            </div>
            <motion.div whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.98 }} className="mt-5">
              <Link href="/checkout" className="block min-w-0 max-w-full break-words rounded-xl bg-accent px-4 py-3.5 text-center font-bold leading-snug text-white shadow transition hover:bg-accent-dark">
                Proceed to Checkout
              </Link>
            </motion.div>
          </aside>
        </div>
      )}
    </div>
  );
}
