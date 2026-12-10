"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, ReactNode } from "react";
import type { CartItem, Product } from "./types";
import { fetchProducts } from "./api";
import { isSupabaseConfigured } from "./supabase";
import { toast } from "sonner";

// Products come from Supabase (lib/api.ts). Cart + wishlist are the
// visitor's own selections, so they stay in localStorage (jr-* keys).
// No demo/seed data anywhere: empty database = empty shop.
interface Shop {
  products: Product[];
  productsLoading: boolean;
  productsError: string;
  supabaseConfigured: boolean;
  refreshProducts: () => Promise<void>;
  cart: CartItem[];
  addToCart: (productId: string, size: string, qty?: number) => void;
  addCustomToCart: (item: CartItem) => void;
  updateQty: (productId: string, size: string, qty: number) => void;
  removeFromCart: (productId: string, size: string) => void;
  clearCart: (silent?: boolean) => void;
  cartCount: number;
  cartTotal: number;
  wishlist: string[];
  toggleWishlist: (id: string) => void;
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
  const [products, setProducts] = useState<Product[]>([]);
  const [productsLoading, setProductsLoading] = useState(true);
  const [productsError, setProductsError] = useState("");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [ready, setReady] = useState(false);

  const refreshProducts = useCallback(async () => {
    setProductsLoading(true);
    try {
      setProducts(await fetchProducts());
      setProductsError("");
    } catch (e) {
      setProductsError(e instanceof Error ? e.message : "Could not load products.");
    } finally {
      setProductsLoading(false);
    }
  }, []);

  useEffect(() => {
    // Drop pre-Supabase demo state from older versions of the site.
    ["kc-products", "kc-orders", "kc-cart", "kc-wishlist",
     "kc2-products", "kc2-orders", "kc2-cart", "kc2-wishlist"].forEach((k) => {
      try { localStorage.removeItem(k); } catch {}
    });
    setCart(load("jr-cart", []));
    setWishlist(load("jr-wishlist", []));
    setReady(true);
    refreshProducts();
  }, [refreshProducts]);

  // Prune cart/wishlist entries whose product no longer exists.
  useEffect(() => {
    if (productsLoading || !ready) return;
    const ids = new Set(products.map((p) => p.id));
    setCart((prev) => {
      const next = prev.filter((c) => c.custom || ids.has(c.productId));
      if (next.length !== prev.length) {
        try { localStorage.setItem("jr-cart", JSON.stringify(next)); } catch {}
      }
      return next;
    });
    setWishlist((prev) => {
      const next = prev.filter((id) => ids.has(id));
      if (next.length !== prev.length) {
        try { localStorage.setItem("jr-wishlist", JSON.stringify(next)); } catch {}
      }
      return next;
    });
  }, [products, productsLoading, ready]);

  const persist = <T,>(key: string, v: T, set: (v: T) => void) => {
    set(v);
    try { localStorage.setItem(key, JSON.stringify(v)); } catch {}
  };

  const value = useMemo<Shop>(() => {
    const priceOf = (c: CartItem) => c.custom?.price ?? products.find((p) => p.id === c.productId)?.price ?? 0;
    return {
      products,
      productsLoading,
      productsError,
      supabaseConfigured: isSupabaseConfigured,
      refreshProducts,
      cart,
      addToCart: (productId, size, qty = 1) => {
        const next = [...cart];
        const i = next.findIndex((c) => c.productId === productId && c.size === size);
        if (i >= 0) next[i] = { ...next[i], qty: next[i].qty + qty };
        else next.push({ productId, size, qty });
        persist("jr-cart", next, setCart);
        const p = products.find((x) => x.id === productId);
        toast.success("Added to cart", {
          description: p ? `${p.name} · Size ${size}` : `Size ${size}`,
        });
        setCartOpen(true);
      },
      addCustomToCart: (item) => {
        persist("jr-cart", [...cart, item], setCart);
        toast.success("Custom jersey added to cart", { description: item.custom?.customization.summary });
        setCartOpen(true);
      },
      updateQty: (productId, size, qty) => {
        const next = cart.map((c) => (c.productId === productId && c.size === size ? { ...c, qty: Math.max(1, qty) } : c));
        persist("jr-cart", next, setCart);
        toast.success("Cart updated", {
          id: `qty-${productId}-${size}`,
          description: `Quantity set to ${Math.max(1, qty)}`,
          duration: 1800,
        });
      },
      removeFromCart: (productId, size) => {
        persist("jr-cart", cart.filter((c) => !(c.productId === productId && c.size === size)), setCart);
        const p = products.find((x) => x.id === productId);
        toast.success("Removed from cart", { description: p ? `${p.name} · Size ${size}` : undefined });
      },
      clearCart: (silent) => {
        persist("jr-cart", [], setCart);
        if (!silent) toast.success("Cart cleared");
      },
      cartCount: cart.reduce((s, c) => s + c.qty, 0),
      cartTotal: cart.reduce((s, c) => s + priceOf(c) * c.qty, 0),
      wishlist,
      toggleWishlist: (id) => {
        const wished = wishlist.includes(id);
        persist("jr-wishlist", wished ? wishlist.filter((w) => w !== id) : [...wishlist, id], setWishlist);
        const p = products.find((x) => x.id === id);
        toast.success(wished ? "Removed from wishlist" : "Saved to wishlist", {
          description: p?.name,
        });
      },
      cartOpen, setCartOpen, ready,
    };
  }, [products, productsLoading, productsError, refreshProducts, cart, wishlist, cartOpen, ready]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useShop(): Shop {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useShop must be used inside <ShopProvider>");
  return ctx;
}
