"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { AlertTriangle, CalendarDays, ExternalLink, PackageSearch, ShoppingBag, Truck, Wallet } from "../../../components/icons";
import { useAuth } from "@/lib/auth";
import { fetchMyOrders } from "@/lib/api";
import { taka, type Order } from "@/lib/types";
import {
  EmptyState,
  OrderProgress,
  OrderStatusBadge,
  SectionHeader,
  Skeleton,
} from "@/components/account/AccountUI";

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
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className="space-y-6"
    >
      <SectionHeader
        eyebrow="Order History"
        title="My Orders"
        note={
          loading
            ? "Loading your orders…"
            : orders.length === 0
              ? "Orders placed while logged in will appear here."
              : `${orders.length} order${orders.length !== 1 ? "s" : ""} on this account`
        }
        action={
          <Link
            href="/track"
            className="inline-flex items-center gap-2 rounded-full border border-black/10 bg-white px-4 py-2 text-sm font-bold text-ink/70 shadow-card transition hover:border-cyan hover:text-ink"
          >
            <Truck size={16} aria-hidden /> Track Order
          </Link>
        }
      />

      {error && (
        <p
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm font-medium text-red-700"
        >
          <AlertTriangle size={18} className="mt-0.5 shrink-0" aria-hidden /> {error}
        </p>
      )}

      {loading ? (
        <div className="space-y-4" role="status" aria-label="Loading your orders">
          {[0, 1].map((i) => (
            <div key={i} className="rounded-[24px] border border-black/[0.06] bg-white p-5 shadow-card sm:p-6">
              <div className="flex items-center justify-between gap-3">
                <Skeleton className="h-6 w-36" />
                <Skeleton className="h-6 w-24 !rounded-full" />
              </div>
              <Skeleton className="mt-4 h-4 w-52 max-w-full" />
              <div className="mt-5 space-y-2.5 border-t border-black/[0.06] pt-4">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-4/5" />
                <Skeleton className="h-5 w-2/5" />
              </div>
            </div>
          ))}
        </div>
      ) : orders.length === 0 ? (
        <EmptyState
          icon={<PackageSearch size={28} aria-hidden />}
          title="No orders yet"
          note="Orders you place while logged in will appear here. Ordered as a guest? Use Track Order with your order code and mobile number."
        >
          <Link
            href="/shop"
            className="slash inline-flex min-w-0 max-w-full flex-wrap items-center justify-center gap-2 break-words bg-accent py-3 pl-5 pr-7 text-center text-[13px] font-black uppercase leading-snug tracking-wide text-white transition hover:bg-accent-dark sm:pl-6 sm:pr-8 sm:text-sm"
          >
            <ShoppingBag size={16} aria-hidden /> Shop Jerseys
          </Link>
          <Link
            href="/track"
            className="inline-flex min-w-0 max-w-full flex-wrap items-center justify-center gap-2 break-words rounded-full border border-black/15 bg-white px-5 py-3 text-center text-sm font-bold leading-snug transition hover:border-cyan sm:px-6"
          >
            <Truck size={16} aria-hidden /> Track Order
          </Link>
        </EmptyState>
      ) : (
        <div className="space-y-4">
          {orders.map((o) => (
            <article
              key={o.id}
              className="overflow-hidden rounded-[24px] border border-black/[0.06] bg-white shadow-card transition hover:shadow-lift"
            >
              <div className="h-1 bg-gradient-to-r from-cyan via-accent to-gold" aria-hidden />
              <div className="p-5 sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="sport-heading truncate text-xl text-ink">{o.code}</h3>
                    <p className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-semibold text-ink/50">
                      <span className="inline-flex items-center gap-1.5">
                        <CalendarDays size={13} aria-hidden /> {o.date}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Wallet size={13} aria-hidden /> {o.payment}
                      </span>
                    </p>
                  </div>
                  <OrderStatusBadge status={o.status} />
                </div>

                <OrderProgress status={o.status} />

                <div className="mt-5 space-y-2.5 border-t border-black/[0.06] pt-4 text-sm">
                  {o.items.map((it, i) => (
                    <p key={i} className="flex items-baseline justify-between gap-3">
                      <span className="min-w-0">
                        <span className="font-semibold text-ink">{it.name}</span>{" "}
                        <span className="whitespace-nowrap text-ink/45">
                          Size {it.size} × {it.qty}
                        </span>
                        {it.customization && (
                          <span className="mt-0.5 block text-xs font-semibold text-accent">
                            Custom
                            {it.customization.customerName ? ` · ${it.customization.customerName}` : ""}
                            {it.customization.number ? ` · #${it.customization.number}` : ""}
                          </span>
                        )}
                      </span>
                      <span className="shrink-0 font-bold text-ink">{taka(it.price * it.qty)}</span>
                    </p>
                  ))}
                  {(o.discount ?? 0) > 0 && (
                    <p className="flex justify-between font-semibold text-green-700">
                      <span>Coupon {o.couponCode}</span>
                      <span>-{taka(o.discount ?? 0)}</span>
                    </p>
                  )}
                  <p className="flex justify-between text-ink/55">
                    <span>Delivery</span>
                    <span>{taka(o.deliveryCharge)}</span>
                  </p>
                  <p className="flex items-baseline justify-between border-t border-dashed border-black/10 pt-3">
                    <span className="text-[11px] font-black uppercase tracking-[0.18em] text-ink/45">Total</span>
                    <span className="sport-heading text-xl text-ink">{taka(o.total)}</span>
                  </p>
                </div>

                {(o.courierName || o.trackingId || o.trackingUrl) && (
                  <div className="mt-4 rounded-xl bg-cyan-light px-4 py-3 text-sm">
                    <p className="flex flex-wrap items-center gap-x-2 gap-y-1 font-bold">
                      <Truck size={15} aria-hidden />
                      {o.courierName || "Courier"}
                      {o.trackingId && <span className="font-semibold text-ink/65">· {o.trackingId}</span>}
                      {o.trackingUrl && (
                        <a href={o.trackingUrl} target="_blank" rel="noreferrer"
                          className="ml-auto inline-flex items-center gap-1 font-bold text-brand hover:underline">
                          Track <ExternalLink size={12} aria-hidden />
                        </a>
                      )}
                    </p>
                  </div>
                )}
                <div className="mt-4 flex justify-end">
                  <Link
                    href={`/track?code=${encodeURIComponent(o.code)}`}
                    className="inline-flex items-center gap-1.5 text-sm font-bold text-cyan-dark transition hover:text-accent"
                  >
                    <Truck size={15} aria-hidden /> Track this order
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </motion.div>
  );
}
