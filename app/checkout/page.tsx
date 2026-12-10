"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, PackageSearch } from "lucide-react";
import { useShop } from "@/lib/store";
import { taka, type Order } from "@/lib/types";
import { createOrder } from "@/lib/api";
import { useAuth, userDisplayName } from "@/lib/auth";

export default function CheckoutPage() {
  const { cart, products, cartTotal, clearCart } = useShop();
  const { user } = useAuth();
  const [form, setForm] = useState({ name: "", email: "", phone: "", address: "", area: "inside", payment: "Cash on Delivery" as Order["payment"], note: "" });

  // Prefill from the logged-in account (guest checkout still works).
  useEffect(() => {
    if (!user) return;
    setForm((f) => ({
      ...f,
      name: f.name || userDisplayName(user),
      email: f.email || user.email || "",
    }));
  }, [user]);
  const [placed, setPlaced] = useState<Order | null>(null);
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState("");
  const delivery = form.area === "inside" ? 60 : 120;
  const total = cartTotal + delivery;

  const set = (k: string, v: string) => setForm({ ...form, [k]: v });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPlacing(true);
    setError("");
    try {
      const order = await createOrder({
        userId: user?.id ?? null,
        email: form.email || user?.email || null,
        customer: form.name,
        phone: form.phone,
        address: form.note ? `${form.address} (Note: ${form.note})` : form.address,
        area: form.area === "inside" ? "Inside Dhaka" : "Outside Dhaka",
        payment: form.payment,
        items: cart.map((c) => {
          const p = products.find((x) => x.id === c.productId)!;
          return { productId: p.id, name: p.name, size: c.size, qty: c.qty, price: p.price };
        }),
        subtotal: cartTotal,
        deliveryCharge: delivery,
        total,
      });
      setPlaced(order);
      clearCart();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not place the order. Please try again.");
    } finally {
      setPlacing(false);
    }
  };

  if (placed) return (
    <div className="mx-auto max-w-xl px-4 py-20 text-center">
      <CheckCircle2 size={64} className="mx-auto text-brand" />
      <h1 className="mt-4 text-3xl font-extrabold">Order Placed!</h1>
      <p className="mt-3 text-ink/70">
        Dhonnobad, {placed.customer}. Your order <span className="font-bold text-brand">{placed.code}</span> is confirmed
        for <span className="font-bold">{taka(placed.total)}</span> ({placed.payment}).
        We will call {placed.phone} to confirm before dispatch.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href={`/track?id=${placed.code}`} className="flex items-center gap-2 rounded-lg bg-brand px-5 py-3 font-semibold text-white"><PackageSearch size={18} /> Track Order</Link>
        <Link href="/#shop" className="rounded-lg border border-black/20 bg-white px-5 py-3 font-semibold">Continue Shopping</Link>
        {user && <Link href="/account" className="rounded-lg border border-black/20 bg-white px-5 py-3 font-semibold">My Orders</Link>}
      </div>
    </div>
  );

  if (cart.length === 0) return (
    <div className="py-24 text-center">
      <p className="text-xl font-bold">Your cart is empty</p>
      <Link href="/#shop" className="mt-4 inline-block rounded-lg bg-brand px-5 py-2.5 font-semibold text-white">Shop Jerseys</Link>
    </div>
  );

  const input = "w-full rounded-lg border border-black/15 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-brand";
  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="font-display text-3xl font-extrabold tracking-tight">Checkout</h1>
      <form onSubmit={submit} className="mt-8 grid gap-8 lg:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          <section className="rounded-2xl border border-black/[0.06] bg-white shadow-card p-6">
            <h2 className="font-bold">Delivery Information</h2>
            {user ? (
              <p className="mt-2 text-sm text-ink/60">Ordering as <b>{user.email}</b> — this order will appear in <Link href="/account" className="font-semibold text-brand hover:underline">My Orders</Link>.</p>
            ) : (
              <p className="mt-2 text-sm text-ink/60">Guest checkout is fine. <Link href="/login?next=/checkout" className="font-semibold text-brand hover:underline">Log in</Link> to save this order to your account.</p>
            )}
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <label className="text-sm font-medium">Full Name *
                <input required className={`${input} mt-1.5`} value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="Your name" /></label>
              <label className="text-sm font-medium">Email {user ? "" : "(optional)"}
                <input type="email" className={`${input} mt-1.5`} value={form.email} onChange={(e) => set("email", e.target.value)} placeholder="you@example.com" /></label>
              <label className="text-sm font-medium">Mobile Number *
                <input required pattern="[0-9+\- ]{11,15}" className={`${input} mt-1.5`} value={form.phone} onChange={(e) => set("phone", e.target.value)} placeholder="01XXX-XXXXXX" /></label>
              <label className="text-sm font-medium sm:col-span-2">Full Address *
                <textarea required rows={2} className={`${input} mt-1.5`} value={form.address} onChange={(e) => set("address", e.target.value)} placeholder="House, road, area, district" /></label>
              <label className="text-sm font-medium">Delivery Area
                <select className={`${input} mt-1.5`} value={form.area} onChange={(e) => set("area", e.target.value)}>
                  <option value="inside">Inside Dhaka — ৳60</option>
                  <option value="outside">Outside Dhaka — ৳120</option>
                </select></label>
              <label className="text-sm font-medium">Order Note (optional)
                <input className={`${input} mt-1.5`} value={form.note} onChange={(e) => set("note", e.target.value)} placeholder="Any instruction?" /></label>
            </div>
          </section>

          <section className="rounded-2xl border border-black/[0.06] bg-white shadow-card p-6">
            <h2 className="font-bold">Payment Method</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {(["Cash on Delivery", "bKash"] as const).map((m) => (
                <label key={m} className={`cursor-pointer rounded-lg border p-4 transition ${form.payment === m ? "border-brand bg-brand-light" : "border-black/15"}`}>
                  <input type="radio" name="payment" className="mr-2 accent-[#0b3d2e]" checked={form.payment === m} onChange={() => set("payment", m)} />
                  <span className="font-semibold">{m}</span>
                  <span className="mt-1 block text-xs text-ink/60">
                    {m === "Cash on Delivery" ? "Pay when your jersey arrives." : "Send advance to our bKash number after ordering."}
                  </span>
                </label>
              ))}
            </div>
          </section>
        </div>

        <aside className="h-fit rounded-2xl border border-black/[0.06] bg-white shadow-card p-6">
          <h2 className="font-bold">Order Summary</h2>
          <div className="mt-4 space-y-3">
            {cart.map((c) => {
              const p = products.find((x) => x.id === c.productId);
              if (!p) return null;
              return (
                <div key={c.productId + c.size} className="flex items-center gap-3 text-sm">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.image} alt={p.name} className="h-12 w-12 rounded-lg object-cover" />
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-1 font-medium">{p.name}</p>
                    <p className="text-xs text-ink/50">Size {c.size} × {c.qty}</p>
                  </div>
                  <span className="font-semibold">{taka(p.price * c.qty)}</span>
                </div>
              );
            })}
          </div>
          <div className="mt-5 space-y-1.5 border-t pt-4 text-sm">
            <p className="flex justify-between"><span>Subtotal</span><span>{taka(cartTotal)}</span></p>
            <p className="flex justify-between"><span>Delivery</span><span>{taka(delivery)}</span></p>
            <p className="flex justify-between text-lg font-extrabold text-brand"><span>Total</span><span>{taka(total)}</span></p>
          </div>
          {error && <p className="mt-4 rounded-lg bg-red-50 px-3 py-2.5 text-sm font-medium text-accent">{error}</p>}
          <button disabled={placing} className="mt-5 w-full rounded-xl bg-accent py-3.5 shadow font-bold text-white transition hover:bg-accent-dark disabled:cursor-not-allowed disabled:opacity-60">
            {placing ? "Placing order…" : `Place Order — ${taka(total)}`}
          </button>
          <p className="mt-3 text-center text-xs text-ink/50">We call to confirm your order before dispatch.</p>
        </aside>
      </form>
    </div>
  );
}
