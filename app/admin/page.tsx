"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle, ImagePlus, LayoutDashboard, LogOut, Mail, Package, Pencil, Plus,
  Settings, ShieldAlert, ShoppingBag, Store, Trash2, TrendingUp, Users, X,
} from "lucide-react";
import { motion } from "framer-motion";
import {
  CATEGORIES, ORDER_STATUSES, statusLabel, taka,
  type Order, type OrderStatus, type Product,
} from "@/lib/types";
import {
  createProduct, deleteProduct, fetchOrders, fetchProducts, updateOrderStatus,
  updateProduct, uploadProductImage, type ProductInput,
} from "@/lib/api";
import { isSupabaseConfigured } from "@/lib/supabase";
import Logo from "@/components/Logo";
import { ADMIN_EMAIL, useAuth } from "@/lib/auth";
import { GoogleIcon } from "@/components/AuthForm";
import { useRouter } from "next/navigation";

// Authentic Supabase Auth gate: only the admin account (ADMIN_EMAIL,
// default ausiaam83@gmail.com) may use this panel. RLS in
// supabase/schema.sql enforces the same email on every write.

type Tab = "dashboard" | "products" | "orders" | "settings";

interface ProductForm extends ProductInput {
  id?: string;
  sizesText: string;
}

const blankForm: ProductForm = {
  name: "", team: "", category: "Club Jerseys", price: 0, oldPrice: undefined,
  badge: "", description: "", sizes: ["M", "L", "XL", "XXL"], sizesText: "M, L, XL, XXL",
  stock: 0, featured: false, image: "",
};

export default function AdminPage() {
  const { user, loading: authLoading, isAdmin, signInWithGoogle, signOut } = useAuth();
  const router = useRouter();
  const [googleBusy, setGoogleBusy] = useState(false);
  const [authError, setAuthError] = useState("");
  const [tab, setTab] = useState<Tab>("dashboard");
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(false);
  const [dataError, setDataError] = useState("");
  const [editing, setEditing] = useState<ProductForm | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [formError, setFormError] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [p, o] = await Promise.all([fetchProducts(), fetchOrders()]);
      setProducts(p);
      setOrders(o);
      setDataError("");
    } catch (e) {
      setDataError(e instanceof Error ? e.message : "Could not load data from Supabase.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { if (isAdmin) loadData(); }, [isAdmin, loadData]);

  const logout = async () => {
    await signOut();
    router.push("/");
    router.refresh();
  };

  const onGoogle = async () => {
    setGoogleBusy(true);
    setAuthError("");
    try {
      await signInWithGoogle("/admin");
    } catch (e) {
      setAuthError(e instanceof Error ? e.message : "Google login could not start.");
      setGoogleBusy(false);
    }
  };

  if (authLoading) return (
    <div className="flex min-h-screen items-center justify-center bg-brand-dark px-4">
      <p className="font-semibold text-white/80">Checking your login…</p>
    </div>
  );

  if (!user || !isAdmin) return (
    <div className="flex min-h-screen items-center justify-center bg-brand-dark px-4 py-12">
      <motion.div initial={{ opacity: 0, y: 26 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
        className="grid w-full max-w-3xl overflow-hidden rounded-3xl bg-white shadow-2xl md:grid-cols-[1fr_1.1fr]">
        <div className="relative hidden md:block">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/hero.jpg" alt="Premium football jerseys" className="absolute inset-0 h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-brand-dark/85 via-transparent to-transparent" />
          <p className="absolute bottom-5 left-5 right-5 font-display text-lg font-extrabold leading-snug text-white">
            Manage your jersey store — products, orders and sales in one place.
          </p>
        </div>
        <div className="p-8">
          <div className="flex justify-center"><Logo dark href={null} /></div>
          <h1 className="mt-3 text-center text-sm font-semibold uppercase tracking-wider text-ink/50">Admin Panel</h1>
          {!user ? (
            <>
              <p className="mt-4 text-center text-sm leading-relaxed text-ink/65">
                Log in with the admin account (<b>{ADMIN_EMAIL}</b>) using Google or email to manage the store.
              </p>
              {authError && <p className="mt-4 rounded-lg bg-red-50 px-3 py-2.5 text-sm font-medium text-accent">{authError}</p>}
              <button onClick={onGoogle} disabled={googleBusy}
                className="mt-6 flex w-full items-center justify-center gap-3 rounded-xl border border-black/15 bg-white py-3 font-bold shadow-sm transition hover:border-black/30 hover:shadow disabled:opacity-60">
                <GoogleIcon /> {googleBusy ? "Opening Google…" : "Continue with Google"}
              </button>
              <Link href="/login?next=/admin"
                className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-brand py-3 font-bold text-white transition hover:bg-brand-dark">
                <Mail size={17} /> Log in with Email
              </Link>
              <p className="mt-4 text-center text-sm text-ink/60">
                No account yet?{" "}
                <Link href="/signup?next=/admin" className="font-bold text-brand hover:underline">Create one</Link>
                {" "}with the admin email.
              </p>
            </>
          ) : (
            <>
              <p className="mt-5 flex gap-2.5 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-accent">
                <ShieldAlert size={19} className="shrink-0" />
                <span>
                  <b>{user.email}</b> is not authorized for the admin panel.
                  Only <b>{ADMIN_EMAIL}</b> can manage this store.
                </span>
              </p>
              <button onClick={logout}
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-brand py-3 font-bold text-white transition hover:bg-brand-dark">
                <LogOut size={17} /> Sign out and use the admin account
              </button>
              <Link href="/account" className="mt-4 block text-center text-sm font-semibold text-brand hover:underline">
                Go to My Account
              </Link>
            </>
          )}
          <Link href="/" className="mt-5 block text-center text-sm text-ink/50 hover:text-brand">← Back to store</Link>
        </div>
      </motion.div>
    </div>
  );

  const revenue = orders.filter((o) => o.status !== "cancelled").reduce((s, o) => s + o.total, 0);
  const customers = new Set(orders.map((o) => o.phone)).size;
  const stats = [
    { icon: TrendingUp, label: "Revenue", value: taka(revenue) },
    { icon: ShoppingBag, label: "Total Orders", value: String(orders.length) },
    { icon: Package, label: "Products", value: String(products.length) },
    { icon: Users, label: "Customers", value: String(customers) },
  ];
  const tabs: { id: Tab; label: string; icon: typeof LayoutDashboard }[] = [
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { id: "products", label: "Products", icon: Package },
    { id: "orders", label: "Orders", icon: ShoppingBag },
    { id: "settings", label: "Settings", icon: Settings },
  ];
  const input = "w-full rounded-lg border border-black/15 px-3 py-2 text-sm outline-none focus:border-brand";

  const openEditor = (p?: Product) => {
    setFormError("");
    setEditing(p ? {
      id: p.id, name: p.name, team: p.team, category: p.category, price: p.price,
      oldPrice: p.oldPrice, badge: p.badge ?? "", description: p.description,
      sizes: p.sizes, sizesText: p.sizes.join(", "), stock: p.stock,
      featured: p.featured, image: p.image,
    } : { ...blankForm });
  };

  const onPhotoFile = async (file: File | undefined) => {
    if (!file || !editing) return;
    setUploading(true);
    setFormError("");
    try {
      const url = await uploadProductImage(file);
      setEditing((prev) => (prev ? { ...prev, image: url } : prev));
    } catch (e) {
      setFormError(e instanceof Error ? e.message : "Photo upload failed.");
    } finally {
      setUploading(false);
    }
  };

  const saveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    setFormError("");
    const inputData: ProductInput = {
      ...editing,
      sizes: editing.sizesText.split(",").map((s) => s.trim()).filter(Boolean),
    };
    try {
      if (editing.id) await updateProduct(editing.id, inputData);
      else await createProduct(inputData);
      setEditing(null);
      await loadData();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Could not save the product.");
    } finally {
      setSaving(false);
    }
  };

  const removeProduct = async (p: Product) => {
    if (!confirm(`Delete "${p.name}"?`)) return;
    try {
      await deleteProduct(p.id);
      await loadData();
    } catch (e) {
      setDataError(e instanceof Error ? e.message : "Could not delete the product.");
    }
  };

  const changeStatus = async (order: Order, status: OrderStatus) => {
    setOrders((prev) => prev.map((o) => (o.id === order.id ? { ...o, status } : o)));
    try {
      await updateOrderStatus(order.id, status);
    } catch (e) {
      setDataError(e instanceof Error ? e.message : "Could not update the order status.");
      loadData();
    }
  };

  const supabaseNotice = !isSupabaseConfigured && (
    <div className="mb-6 flex gap-3 rounded-2xl border border-amber-300 bg-amber-50 px-5 py-4 text-sm text-amber-900">
      <AlertTriangle className="mt-0.5 shrink-0" size={19} />
      <p>
        <b>Supabase is not connected yet.</b> Products and orders cannot be loaded or saved until
        the Supabase project is created, <code className="font-semibold">supabase/schema.sql</code> is run,
        and <code className="font-semibold">NEXT_PUBLIC_SUPABASE_URL</code> +{" "}
        <code className="font-semibold">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> are set in Vercel
        (see README). The shop shows an empty catalogue until then.
      </p>
    </div>
  );

  return (
    <div className="min-h-screen bg-sand lg:flex">
      <aside className="bg-brand-dark text-white lg:min-h-screen lg:w-64 lg:shrink-0">
        <div className="flex items-center justify-between px-5 py-4 lg:block">
          <div>
            <Logo href={null} />
            <span className="mt-1 block text-[11px] font-semibold uppercase tracking-wider text-white/50">Admin Panel</span>
            <span className="mt-0.5 block max-w-[190px] truncate text-xs text-white/60">{user?.email}</span>
          </div>
          <button onClick={logout} className="flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-2 text-sm font-semibold lg:hidden"><LogOut size={15} /> Logout</button>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-col lg:pb-0">
          {tabs.map(({ id, label, icon: Icon }) => (
            <button key={id} onClick={() => setTab(id)}
              className={`flex shrink-0 items-center gap-2.5 rounded-lg px-3.5 py-2.5 text-sm font-semibold transition ${tab === id ? "bg-accent text-white" : "text-white/75 hover:bg-white/10 hover:text-white"}`}>
              <Icon size={17} /> {label}
              {id === "orders" && orders.some((o) => o.status === "pending") &&
                <span className="rounded-full bg-white px-1.5 text-[11px] font-bold text-accent">{orders.filter((o) => o.status === "pending").length}</span>}
            </button>
          ))}
        </nav>
        <div className="hidden px-3 pb-5 lg:mt-8 lg:block">
          <Link href="/" className="flex items-center gap-2.5 rounded-lg px-3.5 py-2.5 text-sm font-semibold text-white/75 hover:bg-white/10 hover:text-white"><Store size={17} /> View Store</Link>
          <button onClick={logout} className="flex w-full items-center gap-2.5 rounded-lg px-3.5 py-2.5 text-sm font-semibold text-white/75 hover:bg-white/10 hover:text-white"><LogOut size={17} /> Logout</button>
        </div>
      </aside>

      <div className="min-w-0 flex-1 px-4 py-6 sm:px-8">
        {supabaseNotice}
        {dataError && (
          <p className="mb-6 rounded-2xl bg-red-50 px-5 py-4 text-sm font-medium text-accent">{dataError}</p>
        )}
        {loading && <p className="mb-4 text-sm font-medium text-ink/50">Loading from Supabase…</p>}

        {tab === "dashboard" && (
          <>
            <h1 className="font-display text-2xl font-extrabold tracking-tight">Dashboard</h1>
            <p className="mt-1 text-sm text-ink/55">Real products and orders from Supabase.</p>
            <div className="mt-6 grid grid-cols-2 gap-4 xl:grid-cols-4">
              {stats.map(({ icon: Icon, label, value }) => (
                <div key={label} className="rounded-xl border border-black/10 bg-white p-5">
                  <span className="inline-block rounded-lg bg-brand-light p-2 text-brand"><Icon size={20} /></span>
                  <p className="mt-3 text-2xl font-black">{value}</p>
                  <p className="text-xs font-medium text-ink/55">{label}</p>
                </div>
              ))}
            </div>
            <h2 className="mt-8 font-bold">Recent Orders</h2>
            <div className="mt-3 overflow-x-auto rounded-xl border border-black/10 bg-white">
              {orders.length === 0 ? (
                <p className="px-5 py-10 text-center text-sm text-ink/50">No orders yet. New customer orders will appear here.</p>
              ) : (
                <table className="w-full min-w-[560px] text-left text-sm">
                  <thead className="border-b bg-sand text-xs uppercase tracking-wide text-ink/50">
                    <tr><th className="px-4 py-3">Order</th><th className="px-4 py-3">Customer</th><th className="px-4 py-3">Total</th><th className="px-4 py-3">Status</th></tr>
                  </thead>
                  <tbody>{orders.slice(0, 5).map((o) => (
                    <tr key={o.id} className="border-b border-black/5">
                      <td className="px-4 py-3 font-bold text-brand">{o.code}</td>
                      <td className="px-4 py-3">{o.customer}</td>
                      <td className="px-4 py-3 font-semibold">{taka(o.total)}</td>
                      <td className="px-4 py-3"><StatusBadge status={o.status} /></td>
                    </tr>))}
                  </tbody>
                </table>
              )}
            </div>
          </>
        )}

        {tab === "products" && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div><h1 className="font-display text-2xl font-extrabold tracking-tight">Products</h1>
                <p className="mt-1 text-sm text-ink/55">Saved to Supabase — changes appear on the storefront for every visitor.</p></div>
              <button onClick={() => openEditor()} className="flex items-center gap-2 rounded-lg bg-accent px-4 py-2.5 font-bold text-white hover:bg-accent-dark"><Plus size={17} /> Add Product</button>
            </div>
            <div className="mt-6 overflow-x-auto rounded-xl border border-black/10 bg-white">
              {products.length === 0 ? (
                <div className="px-5 py-14 text-center">
                  <Package size={40} className="mx-auto text-brand/40" />
                  <p className="mt-3 font-bold">No products yet</p>
                  <p className="mx-auto mt-1 max-w-sm text-sm text-ink/55">Add your first jersey with the Add Product button — upload its photo, set the price, and it goes live on the shop.</p>
                </div>
              ) : (
                <table className="w-full min-w-[720px] text-left text-sm">
                  <thead className="border-b bg-sand text-xs uppercase tracking-wide text-ink/50">
                    <tr><th className="px-4 py-3">Product</th><th className="px-4 py-3">Category</th><th className="px-4 py-3">Price</th><th className="px-4 py-3">Stock</th><th className="px-4 py-3">Actions</th></tr>
                  </thead>
                  <tbody>{products.map((p) => (
                    <tr key={p.id} className="border-b border-black/5">
                      <td className="px-4 py-2.5"><span className="flex items-center gap-3">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={p.image} alt="" className="h-11 w-11 rounded-lg bg-sand object-cover" />
                        <span className="line-clamp-1 max-w-xs font-medium">{p.name}{p.featured && <span className="ml-2 rounded-full bg-brand-light px-2 py-0.5 text-[11px] font-bold text-brand">Featured</span>}</span></span></td>
                      <td className="px-4 py-2.5">{p.category}</td>
                      <td className="px-4 py-2.5 font-semibold">{taka(p.price)}</td>
                      <td className="px-4 py-2.5">{p.stock}</td>
                      <td className="px-4 py-2.5"><span className="flex gap-1">
                        <button onClick={() => openEditor(p)} className="rounded-lg bg-brand-light p-2 text-brand" aria-label="Edit"><Pencil size={15} /></button>
                        <button onClick={() => removeProduct(p)} className="rounded-lg bg-red-50 p-2 text-accent" aria-label="Delete"><Trash2 size={15} /></button>
                      </span></td>
                    </tr>))}
                  </tbody>
                </table>
              )}
            </div>
          </>
        )}

        {tab === "orders" && (
          <>
            <h1 className="font-display text-2xl font-extrabold tracking-tight">Orders</h1>
            <p className="mt-1 text-sm text-ink/55">Change a status — customers see it on the Track Order page.</p>
            <div className="mt-6 space-y-4">
              {orders.length === 0 && (
                <p className="rounded-xl border border-black/10 bg-white px-5 py-12 text-center text-sm text-ink/50">
                  No orders yet. Customer orders from checkout will appear here.
                </p>
              )}
              {orders.map((o) => (
                <div key={o.id} className="rounded-xl border border-black/10 bg-white p-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="font-extrabold">{o.code} <span className="ml-2 text-sm font-medium text-ink/55">{o.customer} · {o.phone} · {o.date}</span></p>
                    <select value={o.status} onChange={(e) => changeStatus(o, e.target.value as OrderStatus)}
                      className="rounded-lg border border-black/15 px-3 py-2 text-sm font-semibold outline-none focus:border-brand">
                      {ORDER_STATUSES.map((s) => <option key={s} value={s}>{statusLabel(s)}</option>)}
                    </select>
                  </div>
                  <p className="mt-1 text-sm text-ink/60">{o.address}{o.area ? ` · ${o.area}` : ""} · {o.payment}</p>
                  <div className="mt-3 space-y-1 border-t pt-3 text-sm">
                    {o.items.map((it, i) => (
                      <p key={i} className="flex justify-between"><span>{it.name} <span className="text-ink/50">(Size {it.size} × {it.qty})</span></span><span className="font-semibold">{taka(it.price * it.qty)}</span></p>
                    ))}
                    <p className="flex justify-between text-ink/60"><span>Delivery</span><span>{taka(o.deliveryCharge)}</span></p>
                    <p className="flex justify-between border-t pt-2 font-extrabold text-brand"><span>Total</span><span>{taka(o.total)}</span></p>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {tab === "settings" && (
          <>
            <h1 className="font-display text-2xl font-extrabold tracking-tight">Settings</h1>
            <div className="mt-6 max-w-2xl space-y-4 rounded-xl border border-black/10 bg-white p-6 text-sm leading-relaxed">
              <p><b>Shop:</b> JR Sportswear</p>
              <p><b>Admin account:</b> {ADMIN_EMAIL} — Google or email login via Supabase Auth. Only this email can open this panel and write products/orders (RLS-enforced).</p>
              <p><b>Signed in as:</b> {user?.email}</p>
              <p>
                <b>Supabase:</b>{" "}
                {isSupabaseConfigured
                  ? <span className="font-semibold text-brand">Connected — products, orders and photo uploads use Supabase.</span>
                  : <span className="font-semibold text-accent">Not connected yet — set the env vars below in Vercel and redeploy.</span>}
              </p>
              <ul className="list-disc space-y-1.5 pl-5 text-ink/70">
                <li><code>NEXT_PUBLIC_SUPABASE_URL</code> — Supabase project URL</li>
                <li><code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> — Supabase anon/public key</li>
                <li>Database + storage + auth policies: run <code>supabase/schema.sql</code> in the Supabase SQL editor (see README).</li>
                <li>Google login: enable the Google provider in Supabase Auth and add the redirect URLs (see README).</li>
                <li>Delivery charge: ৳60 inside Dhaka, ৳120 outside (set in <code>app/checkout/page.tsx</code>).</li>
                <li>Logo: temporary JR text logo in <code>components/Logo.tsx</code> — swap in the real logo file there + <code>app/icon.svg</code>.</li>
              </ul>
            </div>
          </>
        )}
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/50 p-4">
          <form onSubmit={saveProduct} className="mx-auto my-8 w-full max-w-2xl rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold">{editing.id ? "Edit Product" : "Add Product"}</h2>
              <button type="button" onClick={() => setEditing(null)} aria-label="Close"><X /></button>
            </div>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <label className="text-sm font-medium sm:col-span-2">Product Name *
                <input required value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} className={`${input} mt-1.5`} placeholder="Real Madrid Home Jersey 2026-27" /></label>
              <label className="text-sm font-medium">Team
                <input value={editing.team} onChange={(e) => setEditing({ ...editing, team: e.target.value })} className={`${input} mt-1.5`} /></label>
              <label className="text-sm font-medium">Category
                <select value={editing.category} onChange={(e) => setEditing({ ...editing, category: e.target.value })} className={`${input} mt-1.5`}>
                  {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
                </select></label>
              <label className="text-sm font-medium">Price (৳) *
                <input required type="number" min={1} value={editing.price || ""} onChange={(e) => setEditing({ ...editing, price: Number(e.target.value) })} className={`${input} mt-1.5`} /></label>
              <label className="text-sm font-medium">Old Price (৳)
                <input type="number" min={0} value={editing.oldPrice ?? ""} onChange={(e) => setEditing({ ...editing, oldPrice: Number(e.target.value) || undefined })} className={`${input} mt-1.5`} /></label>
              <label className="text-sm font-medium">Stock
                <input type="number" min={0} value={editing.stock} onChange={(e) => setEditing({ ...editing, stock: Number(e.target.value) })} className={`${input} mt-1.5`} /></label>
              <label className="text-sm font-medium">Badge (Hot / New / Best Seller)
                <input value={editing.badge ?? ""} onChange={(e) => setEditing({ ...editing, badge: e.target.value })} className={`${input} mt-1.5`} /></label>
              <label className="text-sm font-medium">Sizes (comma separated)
                <input value={editing.sizesText} onChange={(e) => setEditing({ ...editing, sizesText: e.target.value })} className={`${input} mt-1.5`} placeholder="M, L, XL, XXL" /></label>
              <label className="flex items-center gap-2.5 pt-6 text-sm font-medium">
                <input type="checkbox" checked={editing.featured} onChange={(e) => setEditing({ ...editing, featured: e.target.checked })} className="h-4 w-4 accent-[#0b3d2e]" />
                Featured product
              </label>

              <div className="sm:col-span-2">
                <p className="text-sm font-medium">Product Photo *</p>
                <label className={`mt-1.5 flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-black/25 bg-sand/60 px-4 py-4 text-sm font-semibold transition hover:border-brand hover:text-brand ${uploading ? "pointer-events-none opacity-60" : ""}`}>
                  <ImagePlus size={18} />
                  {uploading ? "Uploading to Supabase…" : "Upload photo to Supabase"}
                  <input type="file" accept="image/*" className="hidden"
                    onChange={(e) => onPhotoFile(e.target.files?.[0])} />
                </label>
                <input required value={editing.image} onChange={(e) => setEditing({ ...editing, image: e.target.value })}
                  className={`${input} mt-2.5`} placeholder="…or paste an image URL" />
                <span className="mt-1 block text-xs text-ink/50">Uploaded photos are stored in the Supabase <b>product-images</b> bucket. Square photos look best.</span>
                {editing.image && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={editing.image} alt="Product preview" className="mt-3 h-36 w-36 rounded-2xl border border-black/10 object-cover shadow-card" />
                )}
              </div>

              <label className="text-sm font-medium sm:col-span-2">Description
                <textarea rows={3} value={editing.description} onChange={(e) => setEditing({ ...editing, description: e.target.value })} className={`${input} mt-1.5`} /></label>
            </div>
            {formError && <p className="mt-4 rounded-lg bg-red-50 px-3 py-2.5 text-sm font-medium text-accent">{formError}</p>}
            <div className="mt-6 flex gap-3">
              <button disabled={saving || uploading} className="flex-1 rounded-lg bg-brand py-3 font-bold text-white hover:bg-brand-dark disabled:opacity-60">
                {saving ? "Saving…" : "Save Product"}
              </button>
              <button type="button" onClick={() => setEditing(null)} className="rounded-lg border border-black/20 px-6 font-semibold">Cancel</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

function StatusBadge({ status }: { status: OrderStatus }) {
  const cls = {
    pending: "bg-amber-100 text-amber-800", confirmed: "bg-blue-100 text-blue-800",
    shipped: "bg-purple-100 text-purple-800", delivered: "bg-green-100 text-green-800",
    cancelled: "bg-red-100 text-red-800",
  }[status];
  return <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${cls}`}>{statusLabel(status)}</span>;
}
