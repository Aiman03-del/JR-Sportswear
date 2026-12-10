"use client";
import { createContext, useContext, useEffect, useMemo, useState, ReactNode } from "react";
import type { CartItem, Order, Product } from "./types";
import { seedOrders, seedProducts } from "./data";

// All state is demo/localStorage for the template.
// Storage keys are versioned (kc2-*) so returning visitors get the new
// 8-product photo catalogue instead of the old 20-product SVG one.
// Later: replace these with API calls (Supabase / your backend) —
// the component API (useShop) can stay the same.
interface Shop {
  products: Product[];
  setProducts: (p: Product[]) => void;
  cart: CartItem[];
  addToCart: (productId: string, size: string, qty?: number) => void;
  updateQty: (productId: string, size: string, qty: number) => void;
  removeFromCart: (productId: string, size: string) => void;
  clearCart: () => void;
  cartCount: number;
  cartTotal: number;
  wishlist: string[];
  toggleWishlist: (id: string) => void;
  orders: Order[];
  setOrders: (o: Order[]) => void;
  cartOpen: boolean;
  setCartOpen: (v: boolean) => void;
  ready: boolean;
}

const Ctx = createContext<Shop | null>(null);

function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch { return fallback; }
}

export function ShopProvider({ children }: { children: ReactNode }) {
  const [products, setProductsState] = useState<Product[]>(seedProducts);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [orders, setOrdersState] = useState<Order[]>(seedOrders);
  const [cartOpen, setCartOpen] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setProductsState(load("kc2-products", seedProducts));
    setCart(load("kc2-cart", []));
    setWishlist(load("kc2-wishlist", []));
    setOrdersState(load("kc2-orders", seedOrders));
    setReady(true);
  }, []);

  const persist = <T,>(key: string, v: T, set: (v: T) => void) => {
    set(v);
    try { localStorage.setItem(key, JSON.stringify(v)); } catch {}
  };

  const value = useMemo<Shop>(() => {
    const priceOf = (id: string) => products.find((p) => p.id === id)?.price ?? 0;
    return {
      products,
      setProducts: (p) => persist("kc2-products", p, setProductsState),
      cart,
      addToCart: (productId, size, qty = 1) => {
        const next = [...cart];
        const i = next.findIndex((c) => c.productId === productId && c.size === size);
        if (i >= 0) next[i] = { ...next[i], qty: next[i].qty + qty };
        else next.push({ productId, size, qty });
        persist("kc2-cart", next, setCart);
        setCartOpen(true);
      },
      updateQty: (productId, size, qty) => {
        const next = cart.map((c) => (c.productId === productId && c.size === size ? { ...c, qty: Math.max(1, qty) } : c));
        persist("kc2-cart", next, setCart);
      },
      removeFromCart: (productId, size) =>
        persist("kc2-cart", cart.filter((c) => !(c.productId === productId && c.size === size)), setCart),
      clearCart: () => persist("kc2-cart", [], setCart),
      cartCount: cart.reduce((s, c) => s + c.qty, 0),
      cartTotal: cart.reduce((s, c) => s + priceOf(c.productId) * c.qty, 0),
      wishlist,
      toggleWishlist: (id) =>
        persist("kc2-wishlist", wishlist.includes(id) ? wishlist.filter((w) => w !== id) : [...wishlist, id], setWishlist),
      orders,
      setOrders: (o) => persist("kc2-orders", o, setOrdersState),
      cartOpen, setCartOpen, ready,
    };
  }, [products, cart, wishlist, orders, cartOpen, ready]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useShop(): Shop {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useShop must be used inside <ShopProvider>");
  return ctx;
}
