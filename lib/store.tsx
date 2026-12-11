"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, ReactNode } from "react";
import type { CartItem, Product } from "./types";
import { fetchProducts, fetchUserCart, saveUserCart } from "./api";
import { useAuth } from "./auth";
import { isSupabaseConfigured } from "./supabase";
import { toast } from "sonner";

// Products come from Supabase (lib/api.ts). Cart + wishlist live in
// localStorage (jr-* keys) for guests; when logged in they also sync to
// the account (user_carts) so they follow the customer across devices.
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

const cartKey = (c: CartItem) => `${c.productId}|${c.size}`;
function mergeCart(local: CartItem[], remote: CartItem[]): CartItem[] {
  const byKey = new Map<string, CartItem>();
  for (const c of remote) if (c && c.productId) byKey.set(cartKey(c), c);
  for (const c of local) {
    if (!c || !c.productId) continue;
    const existing = byKey.get(cartKey(c));
    // Max qty (not sum) so re-login on the same device never doubles.
    byKey.set(cartKey(c), existing ? { ...existing, qty: Math.max(existing.qty, c.qty) } : c);
  }
  return Array.from(byKey.values());
}

export function ShopProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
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

  // Account sync: on login, merge local guest cart/wishlist with the
  // saved account copy (union; max qty per line), then keep saving
  // changes back (debounced). Guests keep using localStorage only.
  const syncedForRef = useRef<string | null>(null);
  const cartRef = useRef(cart);
  cartRef.current = cart;
  const wishlistRef = useRef(wishlist);
  wishlistRef.current = wishlist;

  useEffect(() => {
    if (!ready) return;
    if (!user) { syncedForRef.current = null; return; }
    if (syncedForRef.current === user.id) return;
    let live = true;
    fetchUserCart(user.id).then((remote) => {
      if (!live) return;
      const mergedCart = mergeCart(cartRef.current, remote?.cart ?? []);
      const mergedWishlist = Array.from(new Set([...(remote?.wishlist ?? []), ...wishlistRef.current]));
      setCart(mergedCart);
      setWishlist(mergedWishlist);
      try {
        localStorage.setItem("jr-cart", JSON.stringify(mergedCart));
        localStorage.setItem("jr-wishlist", JSON.stringify(mergedWishlist));
      } catch {}
      syncedForRef.current = user.id;
      saveUserCart(user.id, mergedCart, mergedWishlist);
    });
    return () => { live = false; };
  }, [user, ready]);

  useEffect(() => {
    if (!user || syncedForRef.current !== user.id) return;
    const t = setTimeout(() => saveUserCart(user.id, cart, wishlist), 800);
    return () => clearTimeout(t);
  }, [cart, wishlist, user]);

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
