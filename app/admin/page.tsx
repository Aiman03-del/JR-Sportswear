"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import {
  LayoutDashboard, LogOut, Package, Pencil, Plus, Settings, ShoppingBag,
  Store, Trash2, TrendingUp, Users, X,
} from "lucide-react";
import { useShop } from "@/lib/store";
import { taka, type Category, type OrderStatus, type Product } from "@/lib/types";
import { motion } from "framer-motion";

// DEMO LOGIN — replace with real auth (NextAuth / Supabase Auth) before launch.
const DEMO_EMAIL = "admin@demo.com";
const DEMO_PASSWORD = "admin123";

type Tab = "dashboard" | "products" | "orders" | "settings";
const blank: Product = {
  id: "", name: "", team: "", category: "Club Jerseys", price: 1450, oldPrice: 1850,
  rating: 4.8, reviews: 0, badge: "New", description: "", sizes: ["M", "L", "XL", "XXL"],
  stock: 20, image: "/images/real-madrid-home.jpg",
};

export default function AdminPage() {
  const { products, setProducts, orders, setOrders } = useShop();
  const [authed, setAuthed] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [tab, setTab] = useState<Tab>("dashboard");
  const [editing, setEditing] = useState<Product | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => { setAuthed(localStorage.getItem("kc-admin") === "1"); }, []);

  const login = (e: React.FormEvent) => {
    e.preventDefault();
    if (email.trim().toLowerCase() === DEMO_EMAIL && password === DEMO_PASSWORD) {
      localStorage.setItem("kc-admin", "1");
      setAuthed(true); setError("");
    } else setError("Wrong email or password. Use the demo login below.");
  };
  const logout = () => { localStorage.removeItem("kc-admin"); setAuthed(false); };

  if (!authed) return (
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
        <p className="text-center font-display text-2xl font-black">KitCorner <span className="text-accent">BD</span></p>
        <h1 className="mt-1 text-center text-sm font-semibold uppercase tracking-wider text-ink/50">Admin Panel Login</h1>
        <form onSubmit={login} className="mt-6 space-y-4">
          <label className="block text-sm font-medium">Email
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="admin@demo.com"
              className="mt-1.5 w-full rounded-lg border border-black/15 px-3.5 py-2.5 outline-none focus:border-brand" /></label>
          <label className="block text-sm font-medium">Password
            <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••"
              className="mt-1.5 w-full rounded-lg border border-black/15 px-3.5 py-2.5 outline-none focus:border-brand" /></label>
          {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-accent">{error}</p>}
          <button className="w-full rounded-lg bg-brand py-3 font-bold text-white transition hover:bg-brand-dark">Login to Dashboard</button>
        </form>
        <div className="mt-5 rounded-lg bg-brand-light px-4 py-3 text-center text-sm">
          <p className="font-bold text-brand">Demo Login</p>
          <p className="mt-1">Email: <b>{DEMO_EMAIL}</b></p>
          <p>Password: <b>{DEMO_PASSWORD}</b></p>
          <button onClick={() => { setEmail(DEMO_EMAIL); setPassword(DEMO_PASSWORD); }}
            className="mt-2 text-xs font-bold text-accent hover:underline">Fill demo credentials</button>
        </div>
        <Link href="/" className="mt-5 block text-center text-sm text-ink/50 hover:text-brand">← Back to store</Link>
        </div>
      </motion.div>
    </div>
  );

  const revenue = orders.filter((o) => o.status !== "Cancelled").reduce((s, o) => s + o.total, 0);
  const customers = new Set(orders.map((o) => o.phone)).size;
  const stats = [
    { icon: TrendingUp, label: "Revenue (demo orders)", value: taka(revenue) },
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

  const saveProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    const p = { ...editing, id: editing.id || editing.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") };
    setProducts(products.some((x) => x.id === p.id) ? products.map((x) => (x.id === p.id ? p : x)) : [p, ...products]);
    setEditing(null);
  };

  return (
    <div className="min-h-screen bg-sand lg:flex">
      {/* Sidebar */}
      <aside className="bg-brand-dark text-white lg:min-h-screen lg:w-64 lg:shrink-0">
        <div className="flex items-center justify-between px-5 py-4 lg:block">
          <p className="font-display text-lg font-black">KitCorner <span className="text-red-300">BD</span>
            <span className="block text-[11px] font-semibold uppercase tracking-wider text-white/50">Admin Panel</span></p>
          <button onClick={logout} className="flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-2 text-sm font-semibold lg:hidden"><LogOut size={15} /> Logout</button>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-col lg:pb-0">
          {tabs.map(({ id, label, icon: Icon }) => (
            <button key={id} onClick={() => setTab(id)}
              className={`flex shrink-0 items-center gap-2.5 rounded-lg px-3.5 py-2.5 text-sm font-semibold transition ${tab === id ? "bg-accent text-white" : "text-white/75 hover:bg-white/10 hover:text-white"}`}>
              <Icon size={17} /> {label}
              {id === "orders" && orders.some((o) => o.status === "Pending") &&
                <span className="rounded-full bg-white px-1.5 text-[11px] font-bold text-accent">{orders.filter((o) => o.status === "Pending").length}</span>}
            </button>
          ))}
        </nav>
        <div className="hidden px-3 pb-5 lg:mt-8 lg:block">
          <Link href="/" className="flex items-center gap-2.5 rounded-lg px-3.5 py-2.5 text-sm font-semibold text-white/75 hover:bg-white/10 hover:text-white"><Store size={17} /> View Store</Link>
          <button onClick={logout} className="flex w-full items-center gap-2.5 rounded-lg px-3.5 py-2.5 text-sm font-semibold text-white/75 hover:bg-white/10 hover:text-white"><LogOut size={17} /> Logout</button>
        </div>
      </aside>

      <div className="min-w-0 flex-1 px-4 py-6 sm:px-8">
        {tab === "dashboard" && (
          <>
            <h1 className="font-display text-2xl font-extrabold tracking-tight">Dashboard</h1>
            <p className="mt-1 text-sm text-ink/55">Demo data — stored in this browser (localStorage). Connect a backend to go live.</p>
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
              <table className="w-full min-w-[560px] text-left text-sm">
                <thead className="border-b bg-sand text-xs uppercase tracking-wide text-ink/50">
                  <tr><th className="px-4 py-3">Order</th><th className="px-4 py-3">Customer</th><th className="px-4 py-3">Total</th><th className="px-4 py-3">Status</th></tr>
                </thead>
                <tbody>{orders.slice(0, 5).map((o) => (
                  <tr key={o.id} className="border-b border-black/5">
                    <td className="px-4 py-3 font-bold text-brand">{o.id}</td>
                    <td className="px-4 py-3">{o.customer}</td>
                    <td className="px-4 py-3 font-semibold">{taka(o.total)}</td>
                    <td className="px-4 py-3"><StatusBadge status={o.status} /></td>
                  </tr>))}
                </tbody>
              </table>
            </div>
          </>
        )}

        {tab === "products" && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div><h1 className="font-display text-2xl font-extrabold tracking-tight">Products</h1>
                <p className="mt-1 text-sm text-ink/55">Changes appear on the storefront instantly (this browser).</p></div>
              <button onClick={() => setEditing({ ...blank })} className="flex items-center gap-2 rounded-lg bg-accent px-4 py-2.5 font-bold text-white hover:bg-accent-dark"><Plus size={17} /> Add Product</button>
            </div>
            <div className="mt-6 overflow-x-auto rounded-xl border border-black/10 bg-white">
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead className="border-b bg-sand text-xs uppercase tracking-wide text-ink/50">
                  <tr><th className="px-4 py-3">Product</th><th className="px-4 py-3">Category</th><th className="px-4 py-3">Price</th><th className="px-4 py-3">Stock</th><th className="px-4 py-3">Actions</th></tr>
                </thead>
                <tbody>{products.map((p) => (
                  <tr key={p.id} className="border-b border-black/5">
                    <td className="px-4 py-2.5"><span className="flex items-center gap-3">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={p.image} alt="" className="h-11 w-11 rounded-lg object-cover" />
                      <span className="line-clamp-1 max-w-xs font-medium">{p.name}</span></span></td>
                    <td className="px-4 py-2.5">{p.category}</td>
                    <td className="px-4 py-2.5 font-semibold">{taka(p.price)}</td>
                    <td className="px-4 py-2.5">{p.stock}</td>
                    <td className="px-4 py-2.5"><span className="flex gap-1">
                      <button onClick={() => setEditing({ ...p })} className="rounded-lg bg-brand-light p-2 text-brand" aria-label="Edit"><Pencil size={15} /></button>
                      <button onClick={() => { if (confirm(`Delete "${p.name}"?`)) setProducts(products.filter((x) => x.id !== p.id)); }}
                        className="rounded-lg bg-red-50 p-2 text-accent" aria-label="Delete"><Trash2 size={15} /></button>
                    </span></td>
                  </tr>))}
                </tbody>
              </table>
            </div>
          </>
        )}

        {tab === "orders" && (
          <>
            <h1 className="font-display text-2xl font-extrabold tracking-tight">Orders</h1>
            <p className="mt-1 text-sm text-ink/55">Change a status — customers see it on the Track Order page.</p>
            <div className="mt-6 space-y-4">
              {orders.map((o) => (
                <div key={o.id} className="rounded-xl border border-black/10 bg-white p-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="font-extrabold">{o.id} <span className="ml-2 text-sm font-medium text-ink/55">{o.customer} · {o.phone} · {o.date}</span></p>
                    <select value={o.status}
                      onChange={(e) => setOrders(orders.map((x) => x.id === o.id ? { ...x, status: e.target.value as OrderStatus } : x))}
                      className="rounded-lg border border-black/15 px-3 py-2 text-sm font-semibold outline-none focus:border-brand">
                      {(["Pending", "Confirmed", "Shipped", "Delivered", "Cancelled"] as OrderStatus[]).map((s) => <option key={s}>{s}</option>)}
                    </select>
                  </div>
                  <p className="mt-1 text-sm text-ink/60">{o.address} · {o.payment}</p>
                  <div className="mt-3 space-y-1 border-t pt-3 text-sm">
                    {o.items.map((it, i) => (
                      <p key={i} className="flex justify-between"><span>{it.name} <span className="text-ink/50">(Size {it.size} × {it.qty})</span></span><span className="font-semibold">{taka(it.price * it.qty)}</span></p>
                    ))}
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
            <p className="mt-1 text-sm text-ink/55">Placeholder — wire these to your backend / config when you customize.</p>
            <form className="mt-6 max-w-xl space-y-4 rounded-xl border border-black/10 bg-white p-6"
              onSubmit={(e) => { e.preventDefault(); setSaved(true); }}>
              <label className="block text-sm font-medium">Shop Name<input defaultValue="KitCorner BD" className={`${input} mt-1.5`} /></label>
              <label className="block text-sm font-medium">Support Phone<input defaultValue="+880 1XXX-XXXXXX" className={`${input} mt-1.5`} /></label>
              <label className="block text-sm font-medium">bKash Number (personal)<input placeholder="01XXX-XXXXXX" className={`${input} mt-1.5`} /></label>
              <div className="grid grid-cols-2 gap-4">
                <label className="block text-sm font-medium">Delivery — Inside Dhaka (৳)<input type="number" defaultValue={60} className={`${input} mt-1.5`} /></label>
                <label className="block text-sm font-medium">Delivery — Outside Dhaka (৳)<input type="number" defaultValue={120} className={`${input} mt-1.5`} /></label>
              </div>
              <button className="rounded-lg bg-brand px-6 py-2.5 font-bold text-white hover:bg-brand-dark">Save Settings</button>
              {saved && <p className="text-sm font-semibold text-brand">Saved (demo — not persisted yet).</p>}
            </form>
            <button className="mt-6 rounded-lg border border-accent px-4 py-2.5 text-sm font-bold text-accent hover:bg-red-50"
              onClick={() => { if (confirm("Reset all demo data (products, orders, cart) in this browser?")) { ["kc2-products", "kc2-orders", "kc2-cart", "kc2-wishlist", "kc-products", "kc-orders", "kc-cart", "kc-wishlist"].forEach((k) => localStorage.removeItem(k)); location.reload(); } }}>
              Reset Demo Data
            </button>
          </>
        )}
      </div>

      {/* Product editor modal */}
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
                <input required value={editing.team} onChange={(e) => setEditing({ ...editing, team: e.target.value })} className={`${input} mt-1.5`} /></label>
              <label className="text-sm font-medium">Category
                <select value={editing.category} onChange={(e) => setEditing({ ...editing, category: e.target.value as Category })} className={`${input} mt-1.5`}>
                  {(["Club Jerseys", "National Team", "Retro"] as Category[]).map((c) => <option key={c}>{c}</option>)}
                </select></label>
              <label className="text-sm font-medium">Price (৳) *
                <input required type="number" min={1} value={editing.price} onChange={(e) => setEditing({ ...editing, price: Number(e.target.value) })} className={`${input} mt-1.5`} /></label>
              <label className="text-sm font-medium">Old Price (৳)
                <input type="number" min={0} value={editing.oldPrice ?? ""} onChange={(e) => setEditing({ ...editing, oldPrice: Number(e.target.value) || undefined })} className={`${input} mt-1.5`} /></label>
              <label className="text-sm font-medium">Stock
                <input type="number" min={0} value={editing.stock} onChange={(e) => setEditing({ ...editing, stock: Number(e.target.value) })} className={`${input} mt-1.5`} /></label>
              <label className="text-sm font-medium">Badge (Hot / New / Best Seller)
                <input value={editing.badge ?? ""} onChange={(e) => setEditing({ ...editing, badge: e.target.value || undefined })} className={`${input} mt-1.5`} /></label>
              <label className="text-sm font-medium sm:col-span-2">Product Photo (path or URL)
                <input required value={editing.image} onChange={(e) => setEditing({ ...editing, image: e.target.value })}
                  className={`${input} mt-1.5`} placeholder="/images/real-madrid-home.jpg" />
                <span className="mt-1 block text-xs font-normal text-ink/50">Use a photo from /public/images or paste any image URL. Square photos look best.</span></label>
              <div className="sm:col-span-2">
                <p className="mb-1.5 text-sm font-medium">Photo Preview</p>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={editing.image} alt="Product preview" className="h-36 w-36 rounded-2xl border border-black/10 object-cover shadow-card" />
              </div>
              <label className="text-sm font-medium sm:col-span-2">Description
                <textarea rows={3} value={editing.description} onChange={(e) => setEditing({ ...editing, description: e.target.value })} className={`${input} mt-1.5`} /></label>
            </div>
            <div className="mt-6 flex gap-3">
              <button className="flex-1 rounded-lg bg-brand py-3 font-bold text-white hover:bg-brand-dark">Save Product</button>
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
    Pending: "bg-amber-100 text-amber-800", Confirmed: "bg-blue-100 text-blue-800",
    Shipped: "bg-purple-100 text-purple-800", Delivered: "bg-green-100 text-green-800",
    Cancelled: "bg-red-100 text-red-800",
  }[status];
  return <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${cls}`}>{status}</span>;
}
