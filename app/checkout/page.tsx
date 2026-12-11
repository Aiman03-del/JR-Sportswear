"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useShop } from "@/lib/store";
import { taka, type Order } from "@/lib/types";
import { imgSrc, onImgError } from "@/lib/img-fallback";
import { createOrder, getMyProfile, validateCoupon, type CouponValidation } from "@/lib/api";
import { Tag, X } from "../../components/icons";
import { IconTip } from "@/components/ui/tooltip";
import { useAuth, userDisplayName } from "@/lib/auth";
import { toast } from "sonner";
import { useSiteSettings } from "@/lib/settings";
import { AppSelect } from "@/components/ui/app-select";

export default function CheckoutPage() {
  const router = useRouter();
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
  const [placing, setPlacing] = useState(false);
  const [blocked, setBlocked] = useState(false);

  useEffect(() => {
    if (!user) { setBlocked(false); return; }
    getMyProfile(user.id).then((p) => setBlocked(Boolean(p?.isBlocked))).catch(() => {});
  }, [user]);
  const [error, setError] = useState("");
  const { settings } = useSiteSettings();
  const delivery = form.area === "inside" ? settings.deliveryInsideDhaka : settings.deliveryOutsideDhaka;
  const [couponInput, setCouponInput] = useState("");
  const [coupon, setCoupon] = useState<CouponValidation | null>(null);
  const [couponBusy, setCouponBusy] = useState(false);
  const discount = coupon?.ok ? Math.min(coupon.discount, cartTotal) : 0;
  const total = Math.max(0, cartTotal - discount) + delivery;

  const applyCoupon = async () => {
    const code = couponInput.trim().toUpperCase();
    if (!code || couponBusy) return;
    setCouponBusy(true);
    try {
      const res = await validateCoupon(code, cartTotal, form.email || user?.email);
      if (res.ok) {
        setCoupon(res);
        toast.success("Coupon applied", { description: `${res.code} — you save ${taka(res.discount)}.` });
      } else {
        setCoupon(null);
        toast.error("Coupon not applied", { description: res.error || "This coupon code is not valid." });
      }
    } catch (err) {
      toast.error("Coupon check failed", {
        description: err instanceof Error ? err.message : "Please try again.",
      });
    } finally {
      setCouponBusy(false);
    }
  };

  // Cart changed after applying: re-validate (percent/min-order may change).
  useEffect(() => {
    if (!coupon?.ok || !coupon.code) return;
    let live = true;
    validateCoupon(coupon.code, cartTotal, form.email || user?.email)
      .then((res) => {
        if (!live) return;
        if (res.ok) setCoupon(res);
        else {
          setCoupon(null);
          setCouponInput("");
          toast.error("Coupon removed", { description: res.error || "Coupon no longer applies to this cart." });
        }
      })
      .catch(() => {});
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cartTotal]);

  const set = (k: string, v: string) => setForm({ ...form, [k]: v });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (blocked) {
      setError("Your account is blocked, so you cannot place orders. Contact the store if you think this is a mistake.");
      toast.error("Account blocked", { description: "Orders are disabled for this account." });
      return;
    }
    setPlacing(true);
    setError("");
    try {
      const order = await createOrder({
        userId: user?.id ?? null,
        email: form.email || user?.email || null,
        customer: form.name,
        phone: form.phone,
        address: form.note ? `${form.address} (Note: ${form.note})` : form.address,
        area: form.area === "inside" ? `Inside ${settings.city}` : `Outside ${settings.city}`,
        payment: form.payment,
        items: cart.map((c) => {
          if (c.custom) return { name: c.custom.name, size: c.size, qty: c.qty, price: c.custom.price, customization: c.custom.customization };
          const p = products.find((x) => x.id === c.productId)!;
          return { productId: p.id, name: p.name, size: c.size, qty: c.qty, price: p.price };
        }),
        subtotal: cartTotal,
        discount,
        couponCode: coupon?.ok ? coupon.code ?? null : null,
        deliveryCharge: delivery,
        total,
      });
      try {
        sessionStorage.setItem("jr-last-order", JSON.stringify(order));
      } catch {}
      clearCart(true);
      toast.success("Order placed successfully", { description: `Order code ${order.code} — keep it for tracking.` });
      router.push(`/checkout/success?code=${encodeURIComponent(order.code)}`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not place the order. Please try again.";
      setError(msg);
      toast.error("Order could not be placed", { description: msg });
    } finally {
      setPlacing(false);
    }
  };

  if (cart.length === 0) return (
    <div className="py-24 text-center">
      <p className="text-xl font-bold">Your cart is empty</p>
      <Link href="/shop" className="mt-4 inline-block rounded-lg bg-brand px-5 py-2.5 font-semibold text-white">Shop Jerseys</Link>
    </div>
  );

  const input = "w-full rounded-lg border border-black/15 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-brand";
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:py-16">
      <h1 className="font-display text-3xl font-extrabold tracking-tight">Checkout</h1>
      <form onSubmit={submit} className="mt-10 grid gap-8 lg:gap-10 lg:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          <section className="rounded-2xl border border-black/[0.06] bg-white shadow-card p-6">
            <h2 className="font-bold">Delivery Information</h2>
            {blocked && (
              <p role="alert" className="mt-3 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-accent">
                Your account is blocked, so you cannot place orders. Contact the store if you think this is a mistake.
              </p>
            )}
            {user ? (
              <p className="mt-2 text-sm text-ink/60">Ordering as <b>{user.email}</b> — this order will appear in <Link href="/account/orders" className="font-semibold text-brand hover:underline">My Orders</Link>.</p>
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
              <div className="text-sm font-medium">Delivery Area
                <AppSelect
                  className="mt-1.5"
                  aria-label="Delivery area"
                  value={form.area}
                  onValueChange={(v) => set("area", v)}
                  options={[
                    { value: "inside", label: `Inside ${settings.city} — Tk ${settings.deliveryInsideDhaka}` },
                    { value: "outside", label: `Outside ${settings.city} — Tk ${settings.deliveryOutsideDhaka}` },
                  ]}
                /></div>
              <label className="text-sm font-medium">Order Note (optional)
                <input className={`${input} mt-1.5`} value={form.note} onChange={(e) => set("note", e.target.value)} placeholder="Any instruction?" /></label>
            </div>
          </section>

          <section className="rounded-2xl border border-black/[0.06] bg-white shadow-card p-6">
            <h2 className="font-bold">Payment Method</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {(["Cash on Delivery", "bKash"] as const).map((m) => (
                <label key={m} className={`cursor-pointer rounded-lg border p-4 transition ${form.payment === m ? "border-brand bg-brand-light" : "border-black/15"}`}>
                  <input type="radio" name="payment" className="mr-2 accent-[#dd1c77]" checked={form.payment === m} onChange={() => set("payment", m)} />
                  <span className="font-semibold">{m}</span>
                  <span className="mt-1 block text-xs text-ink/60">
                    {m === "Cash on Delivery" ? "Pay when your jersey arrives." : settings.bkashNumber ? `Send advance to bKash: ${settings.bkashNumber}` : "Send advance to our bKash number after ordering."}
                  </span>
                </label>
              ))}
            </div>
            {(settings.bkashNumber || settings.nagadNumber || settings.whatsappNumber) && (
              <p className="mt-4 rounded-xl bg-cyan-light px-4 py-3 text-sm">
                {settings.bkashNumber && <>bKash: <b>{settings.bkashNumber}</b>{" · "}</>}
                {settings.nagadNumber && <>Nagad: <b>{settings.nagadNumber}</b>{" · "}</>}
                {settings.whatsappNumber && <>WhatsApp: <b>{settings.whatsappNumber}</b></>}
              </p>
            )}
          </section>
        </div>

        <aside className="h-fit rounded-2xl border border-black/[0.06] bg-white shadow-card p-6">
          <h2 className="font-bold">Order Summary</h2>
          <div className="mt-4 space-y-3">
            {cart.map((c) => {
              const found = products.find((x) => x.id === c.productId);
              const p = found ?? (c.custom ? { name: c.custom.name, price: c.custom.price, image: c.custom.image } : null);
              if (!p) return null;
              return (
                <div key={c.productId + c.size} className="flex items-center gap-3 text-sm">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={imgSrc(p.image)} onError={onImgError} alt={p.name} className="h-12 w-12 rounded-lg object-cover" />
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-1 font-medium">{p.name}</p>
                    <p className="text-xs text-ink/50">Size {c.size} × {c.qty}</p>{c.custom && <p className="text-xs font-semibold text-accent">{c.custom.customization.summary}</p>}
                  </div>
                  <span className="font-semibold">{taka(p.price * c.qty)}</span>
                </div>
              );
            })}
          </div>
          <div className="mt-5 border-t pt-4">
            {coupon?.ok ? (
              <p className="flex items-center gap-2 rounded-xl bg-green-50 px-3.5 py-2.5 text-sm font-semibold text-green-800">
                <Tag size={15} aria-hidden />
                <span className="min-w-0 flex-1 truncate">{coupon.code} applied — save {taka(discount)}</span>
                <IconTip label="Remove coupon">
                  <button
                    type="button" aria-label="Remove coupon"
                    onClick={() => { setCoupon(null); setCouponInput(""); }}
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-green-800 transition hover:bg-green-100 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-green-200"
                  >
                    <X size={15} aria-hidden />
                  </button>
                </IconTip>
              </p>
            ) : (
              <div className="flex gap-2">
                <label className="relative min-w-0 flex-1">
                  <Tag size={15} aria-hidden className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink/35" />
                  <input
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                    onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); applyCoupon(); } }}
                    placeholder="Coupon code"
                    aria-label="Coupon code"
                    className="w-full rounded-lg border border-black/15 bg-white py-2.5 pl-9 pr-3 text-sm font-semibold uppercase tracking-wide outline-none focus:border-brand"
                  />
                </label>
                <button
                  type="button" onClick={applyCoupon} disabled={couponBusy || !couponInput.trim()}
                  className="shrink-0 rounded-lg bg-brand px-4 py-2.5 text-sm font-bold text-white transition hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {couponBusy ? "Checking…" : "Apply"}
                </button>
              </div>
            )}
          </div>
          <div className="mt-4 space-y-1.5 text-sm">
            <p className="flex justify-between"><span>Subtotal</span><span>{taka(cartTotal)}</span></p>
            {discount > 0 && (
              <p className="flex justify-between font-semibold text-green-700">
                <span>Coupon {coupon?.code}</span><span>-{taka(discount)}</span>
              </p>
            )}
            <p className="flex justify-between"><span>Delivery</span><span>{taka(delivery)}</span></p>
            <p className="flex justify-between text-lg font-extrabold text-brand"><span>Total</span><span>{taka(total)}</span></p>
          </div>
          {error && <p className="mt-4 rounded-lg bg-red-50 px-3 py-2.5 text-sm font-medium text-accent">{error}</p>}
          <button disabled={placing || blocked} className="mt-5 w-full min-w-0 max-w-full break-words rounded-xl bg-accent px-4 py-3.5 text-center font-bold leading-snug text-white shadow transition hover:bg-accent-dark disabled:cursor-not-allowed disabled:opacity-60">
            {blocked ? "Account blocked" : placing ? "Placing order…" : `Place Order — ${taka(total)}`}
          </button>
          <p className="mt-3 text-center text-xs text-ink/50">We call to confirm your order before dispatch.</p>
        </aside>
      </form>
    </div>
  );
}
