"use client";
import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ExternalLink, PackageSearch, Truck } from "../../components/icons";
import { taka, statusLabel, type Order } from "@/lib/types";
import { trackOrder } from "@/lib/api";
import { toast } from "sonner";

const STEPS = ["pending", "confirmed", "shipped", "delivered"] as const;

function Tracker() {
  const params = useSearchParams();
  const [code, setCode] = useState(params.get("code") ?? params.get("id") ?? "");
  const [phone, setPhone] = useState("");
  const [order, setOrder] = useState<Order | null>(null);
  const [searched, setSearched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const stepIdx = order ? STEPS.indexOf(order.status as (typeof STEPS)[number]) : -1;

  const search = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const found = await trackOrder(code, phone);
      setOrder(found);
      setSearched(true);
      if (found) toast.success("Order found", { description: `${found.code} · ${statusLabel(found.status)}` });
      else toast.error("Order not found", { description: "Check the order code and mobile number, then try again." });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not look up the order. Please try again.";
      setError(msg);
      toast.error("Tracking failed", { description: msg });
    } finally {
      setLoading(false);
    }
  };

  const input =
    "w-full rounded-xl border border-black/15 bg-white px-4 py-3 outline-none focus:border-brand";

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:py-16">
      <h1 className="flex items-center gap-2 font-display text-3xl font-extrabold tracking-tight">
        <PackageSearch /> Track Your Order
      </h1>
      <p className="mt-2 text-sm text-ink/60">
        Enter your order code (for example JR-123456) and the mobile number you used at checkout.
      </p>
      <form className="mt-6 grid gap-3 sm:grid-cols-[1fr_1fr_auto]" onSubmit={search}>
        <input value={code} onChange={(e) => setCode(e.target.value)} required
          placeholder="Order code" className={input} aria-label="Order code" />
        <input value={phone} onChange={(e) => setPhone(e.target.value)} required
          placeholder="Mobile number" className={input} aria-label="Mobile number" />
        <button disabled={loading}
          className="min-w-0 max-w-full break-words rounded-xl bg-brand px-5 py-3 text-center font-bold leading-snug text-white transition hover:bg-brand-dark disabled:opacity-60 sm:px-6">
          {loading ? "Searching…" : "Track"}
        </button>
      </form>

      {error && (
        <p className="mt-8 rounded-lg bg-red-50 px-4 py-3 text-sm font-medium text-accent">{error}</p>
      )}
      {searched && !order && !error && (
        <p className="mt-8 rounded-lg bg-red-50 px-4 py-3 text-sm font-medium text-accent">
          No order found with that code and mobile number. Please check both and try again.
        </p>
      )}

      {order && (
        <div className="mt-8 rounded-2xl border border-black/[0.06] bg-white p-6 shadow-card">
          <div className="flex flex-wrap justify-between gap-2">
            <p className="font-extrabold">Order {order.code}</p>
            <span className="rounded-full bg-brand-light px-3 py-1 text-xs font-bold text-brand">
              {statusLabel(order.status)}
            </span>
          </div>
          <p className="mt-1 text-sm text-ink/60">
            {order.customer} · {order.address} · {order.date}
          </p>

          {order.status === "cancelled" ? (
            <p className="mt-6 font-semibold text-accent">This order was cancelled.</p>
          ) : (
            <div className="mt-8 flex">
              {STEPS.map((s, i) => (
                <div key={s} className="relative flex-1 text-center">
                  {i > 0 && (
                    <span className={`absolute left-[-50%] top-3 h-1 w-full ${i <= stepIdx ? "bg-brand" : "bg-black/10"}`} />
                  )}
                  <span className={`relative mx-auto block h-6 w-6 rounded-full border-4 ${i <= stepIdx ? "border-brand bg-brand" : "border-black/15 bg-white"}`} />
                  <span className={`mt-2 block text-xs font-semibold ${i <= stepIdx ? "text-brand" : "text-ink/40"}`}>
                    {statusLabel(s)}
                  </span>
                </div>
              ))}
            </div>
          )}

          <div className="mt-8 space-y-2 border-t pt-4 text-sm">
            {order.items.map((it, i) => (
              <p key={i} className="flex justify-between gap-3">
                <span>{it.name} <span className="text-ink/50">(Size {it.size} × {it.qty})</span></span>
                <span className="font-semibold">{taka(it.price * it.qty)}</span>
              </p>
            ))}
            {(order.discount ?? 0) > 0 && (
              <p className="flex justify-between font-semibold text-green-700">
                <span>Coupon {order.couponCode}</span><span>-{taka(order.discount ?? 0)}</span>
              </p>
            )}
            <p className="flex justify-between text-ink/60">
              <span>Delivery</span><span>{taka(order.deliveryCharge)}</span>
            </p>
            <p className="flex justify-between border-t pt-2 font-extrabold text-brand">
              <span>Total ({order.payment})</span><span>{taka(order.total)}</span>
            </p>
          </div>

          {(order.courierName || order.trackingId || order.trackingUrl) && (
            <div className="mt-6 rounded-xl bg-cyan-light px-4 py-3.5 text-sm">
              <p className="flex items-center gap-2 font-bold">
                <Truck size={16} aria-hidden /> Courier tracking
              </p>
              <p className="mt-1 text-ink/70">
                {order.courierName && <>{order.courierName}</>}
                {order.courierName && order.trackingId && " · "}
                {order.trackingId && <>Tracking ID: <b>{order.trackingId}</b></>}
              </p>
              {order.trackingUrl && (
                <a href={order.trackingUrl} target="_blank" rel="noreferrer"
                  className="mt-2 inline-flex items-center gap-1.5 font-bold text-brand hover:underline">
                  Track on courier site <ExternalLink size={13} aria-hidden />
                </a>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function TrackPage() {
  return (
    <Suspense fallback={<p className="py-24 text-center text-ink/50">Loading…</p>}>
      <Tracker />
    </Suspense>
  );
}
