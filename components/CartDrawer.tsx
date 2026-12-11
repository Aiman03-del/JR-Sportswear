"use client";
import Link from "next/link";
import { Minus, Plus, ShoppingBag, Trash2, Truck, X } from "./icons";
import { useShop } from "@/lib/store";
import { useSiteSettings } from "@/lib/settings";
import { taka } from "@/lib/types";
import { imgSrc, onImgError } from "@/lib/img-fallback";
import { AnimatePresence, motion, EASE } from "./motion";
import { IconTip } from "@/components/ui/tooltip";
import { announceOverlay, useCloseOnOtherOverlay, useEscapeClose } from "@/lib/overlay";
import { useEffect } from "react";
import { usePathname } from "next/navigation";

export default function CartDrawer() {
  const { cart, products, cartOpen, setCartOpen, updateQty, removeFromCart, cartTotal } = useShop();
  const { settings } = useSiteSettings();
  const close = () => setCartOpen(false);
  const pathname = usePathname();
  // Opening the drawer (incl. add-to-cart) closes menu/chat/dropdowns;
  // another overlay opening, Escape, or route change closes the drawer.
  useEffect(() => { if (cartOpen) announceOverlay("cart"); }, [cartOpen]);
  useCloseOnOtherOverlay("cart", close);
  useEscapeClose(cartOpen, close);
  useEffect(() => { setCartOpen(false); }, [pathname, setCartOpen]);
  return (
    <AnimatePresence>
      {cartOpen && (
        <div className="fixed inset-0 z-50" role="dialog" aria-label="Shopping cart">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="absolute inset-0 bg-black/55 backdrop-blur-[2px]"
            onClick={close}
          />
          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ duration: 0.42, ease: EASE }}
            className="absolute right-0 top-0 flex h-full w-full max-w-md flex-col bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b px-5 py-4">
              <h2 className="flex items-center gap-2 font-display text-lg font-extrabold">
                <ShoppingBag size={20} className="text-brand" /> Your Cart
                {cart.length > 0 && (
                  <span className="rounded-full bg-brand-light px-2 py-0.5 text-xs font-bold text-brand">
                    {cart.reduce((s, c) => s + c.qty, 0)} item{cart.reduce((s, c) => s + c.qty, 0) !== 1 ? "s" : ""}
                  </span>
                )}
              </h2>
              <IconTip label="Close cart" side="left">
                <motion.button whileTap={{ scale: 0.88 }} onClick={close} aria-label="Close cart" className="rounded-full p-1.5 transition hover:bg-black/5">
                  <X aria-hidden />
                </motion.button>
              </IconTip>
            </div>
            <div className="scrollbar-theme flex-1 overflow-y-auto px-5 py-4">
              {cart.length === 0 ? (
                <div className="py-16 text-center text-ink/50">
                  <ShoppingBag size={44} className="mx-auto mb-3 opacity-40" />
                  <p className="font-medium">Your cart is empty.</p>
                  <p className="mt-1 text-sm">Your next favourite jersey is one tap away.</p>
                  <Link href="/shop" onClick={close} className="mt-5 inline-block rounded-xl bg-brand px-5 py-2.5 text-sm font-bold text-white transition hover:bg-brand-dark">
                    Continue Shopping
                  </Link>
                </div>
              ) : (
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
                        className="mb-3.5 flex gap-3 rounded-2xl border border-black/[0.07] bg-white p-3 shadow-card"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={imgSrc(p.image)} onError={onImgError} alt={p.name} className="h-20 w-20 shrink-0 rounded-xl object-cover" />
                        <div className="min-w-0 flex-1">
                          <p className="line-clamp-2 text-sm font-semibold leading-snug">{p.name}</p>
                          <p className="mt-0.5 text-xs text-ink/50">Size: {item.size} · {taka(p.price)} each</p>
                      {item.custom && <p className="mt-1 text-xs font-semibold text-accent">{item.custom.customization.summary}</p>}
                          <div className="mt-2 flex items-center justify-between">
                            <div className="flex items-center rounded-lg border border-black/10">
                              <IconTip label="Decrease quantity">
                                <button className="px-2 py-1 transition hover:text-brand" onClick={() => updateQty(item.productId, item.size, item.qty - 1)} aria-label="Decrease quantity"><Minus size={14} aria-hidden /></button>
                              </IconTip>
                              <span className="w-7 text-center text-sm font-bold">{item.qty}</span>
                              <IconTip label="Increase quantity">
                                <button className="px-2 py-1 transition hover:text-brand" onClick={() => updateQty(item.productId, item.size, item.qty + 1)} aria-label="Increase quantity"><Plus size={14} aria-hidden /></button>
                              </IconTip>
                            </div>
                            <span className="font-display font-extrabold text-brand">{taka(p.price * item.qty)}</span>
                          </div>
                        </div>
                        <IconTip label="Remove item" side="left">
                          <button onClick={() => removeFromCart(item.productId, item.size)} className="self-start text-ink/35 transition hover:text-accent" aria-label={`Remove ${p.name} from cart`}><Trash2 size={17} aria-hidden /></button>
                        </IconTip>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              )}
            </div>
            {cart.length > 0 && (
              <div className="border-t bg-sand/60 px-5 py-4">
                <p className="mb-3 flex items-center gap-2 text-xs font-medium text-ink/60">
                  <Truck size={15} className="text-brand" /> Delivery {taka(settings.deliveryInsideDhaka)} inside {settings.city} · {taka(settings.deliveryOutsideDhaka)} outside {settings.city} · Cash on delivery
                </p>
                <div className="mb-4 flex justify-between">
                  <span className="text-sm font-medium">Subtotal</span>
                  <span className="font-display text-lg font-extrabold text-brand">{taka(cartTotal)}</span>
                </div>
                <motion.div whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.98 }}>
                  <Link href="/checkout" onClick={close} className="block min-w-0 max-w-full break-words rounded-xl bg-accent px-4 py-3.5 text-center font-bold leading-snug text-white shadow transition hover:bg-accent-dark">
                    Proceed to Checkout
                  </Link>
                </motion.div>
                <Link href="/cart" onClick={close} className="mt-2.5 block w-full py-1 text-center text-sm font-semibold text-brand transition hover:underline">
                  View full cart
                </Link>
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
