"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { PackageSearch } from "../../../components/icons";
import { useAuth } from "@/lib/auth";
import { fetchMyOrders } from "@/lib/api";
import { statusLabel, taka, type Order } from "@/lib/types";

export default function MyOrdersPage() {
  const { user } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user) return;
    fetchMyOrders(user.id)
      .then(setOrders)
      .catch((e) => setError(e instanceof Error ? e.message : "Could not load your orders."))
      .finally(() => setLoading(false));
  }, [user]);

  return (
    <div>
      <h2 className="font-display text-xl font-extrabold tracking-tight">My Orders</h2>
      {error && <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-accent">{error}</p>}
      {loading ? (
        <p className="mt-4 text-sm text-ink/55">Loading your orders…</p>
      ) : orders.length === 0 ? (
        <div className="mt-4 rounded-2xl border border-black/[0.06] bg-white px-5 py-12 text-center shadow-card">
          <PackageSearch size={38} className="mx-auto text-brand/40" />
          <p className="mt-3 font-bold">No orders on this account yet</p>
          <p className="mx-auto mt-1 max-w-sm text-sm leading-relaxed text-ink/55">
            Orders you place while logged in will appear here. Ordered as a guest?
            Use Track Order with your order code and mobile number.
          </p>
          <div className="mt-5 flex justify-center gap-3">
            <Link href="/shop" className="rounded-lg bg-brand px-5 py-2.5 font-semibold text-white">Shop Jerseys</Link>
            <Link href="/track" className="rounded-lg border border-black/20 bg-white px-5 py-2.5 font-semibold">Track Order</Link>
          </div>
        </div>
      ) : (
        <div className="mt-4 space-y-4">
          {orders.map((o) => (
            <div key={o.id} className="rounded-2xl border border-black/[0.06] bg-white p-5 shadow-card">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-extrabold">
                  {o.code}
                  <span className="ml-2 text-sm font-medium text-ink/55">{o.date} · {o.payment}</span>
                </p>
                <span className="rounded-full bg-brand-light px-3 py-1 text-xs font-bold text-brand">
                  {statusLabel(o.status)}
                </span>
              </div>
              <div className="mt-3 space-y-1 border-t pt-3 text-sm">
                {o.items.map((it, i) => (
                  <p key={i} className="flex justify-between gap-3">
                    <span>{it.name} <span className="text-ink/50">(Size {it.size} × {it.qty})</span></span>
                    <span className="font-semibold">{taka(it.price * it.qty)}</span>
                  </p>
                ))}
                <p className="flex justify-between text-ink/60"><span>Delivery</span><span>{taka(o.deliveryCharge)}</span></p>
                <p className="flex justify-between border-t pt-2 font-extrabold text-brand">
                  <span>Total</span><span>{taka(o.total)}</span>
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
