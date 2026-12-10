"use client";
import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { PackageSearch } from "lucide-react";
import { useShop } from "@/lib/store";
import { taka } from "@/lib/types";

const STEPS = ["Pending", "Confirmed", "Shipped", "Delivered"] as const;

function Tracker() {
  const { orders } = useShop();
  const params = useSearchParams();
  const [id, setId] = useState(params.get("id") ?? "");
  const [searched, setSearched] = useState(!!params.get("id"));
  const order = orders.find((o) => o.id.toLowerCase() === id.trim().toLowerCase());
  const stepIdx = order ? STEPS.indexOf(order.status as typeof STEPS[number]) : -1;

  return (
    <div className="mx-auto max-w-2xl px-4 py-14">
      <h1 className="flex items-center gap-2 font-display text-3xl font-extrabold tracking-tight"><PackageSearch /> Track Your Order</h1>
      <p className="mt-2 text-sm text-ink/60">Enter your order ID (demo: try <button className="font-bold text-brand" onClick={() => { setId("KC-1003"); setSearched(true); }}>KC-1003</button>).</p>
      <form className="mt-6 flex" onSubmit={(e) => { e.preventDefault(); setSearched(true); }}>
        <input value={id} onChange={(e) => setId(e.target.value)} placeholder="e.g. KC-1005"
          className="w-full rounded-l-lg border border-black/15 bg-white px-4 py-3 outline-none focus:border-brand" />
        <button className="rounded-r-lg bg-brand px-6 font-bold text-white transition hover:bg-brand-dark">Track</button>
      </form>

      {searched && !order && <p className="mt-8 rounded-lg bg-red-50 px-4 py-3 text-sm font-medium text-accent">No order found with that ID. Please check and try again.</p>}

      {order && (
        <div className="mt-8 rounded-2xl border border-black/[0.06] bg-white p-6 shadow-card">
          <div className="flex flex-wrap justify-between gap-2">
            <p className="font-extrabold">Order {order.id}</p>
            <span className="rounded-full bg-brand-light px-3 py-1 text-xs font-bold text-brand">{order.status}</span>
          </div>
          <p className="mt-1 text-sm text-ink/60">{order.customer} · {order.address} · {order.date}</p>

          {order.status === "Cancelled" ? (
            <p className="mt-6 font-semibold text-accent">This order was cancelled.</p>
          ) : (
            <div className="mt-8 flex">
              {STEPS.map((s, i) => (
                <div key={s} className="relative flex-1 text-center">
                  {i > 0 && <span className={`absolute left-[-50%] top-3 h-1 w-full ${i <= stepIdx ? "bg-brand" : "bg-black/10"}`} />}
                  <span className={`relative mx-auto block h-6 w-6 rounded-full border-4 ${i <= stepIdx ? "border-brand bg-brand" : "border-black/15 bg-white"}`} />
                  <span className={`mt-2 block text-xs font-semibold ${i <= stepIdx ? "text-brand" : "text-ink/40"}`}>{s}</span>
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
            <p className="flex justify-between border-t pt-2 font-extrabold text-brand"><span>Total ({order.payment})</span><span>{taka(order.total)}</span></p>
          </div>
        </div>
      )}
    </div>
  );
}

export default function TrackPage() {
  return <Suspense fallback={<p className="py-24 text-center text-ink/50">Loading…</p>}><Tracker /></Suspense>;
}
