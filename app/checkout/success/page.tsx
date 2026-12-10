"use client";
import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, PackageSearch } from "../../../components/icons";
import { taka, type Order } from "@/lib/types";
import { useAuth } from "@/lib/auth";
import { useSiteSettings } from "@/lib/settings";

function Success() {
  const params = useSearchParams();
  const code = params.get("code") ?? "";
  const { user } = useAuth();
  const { settings } = useSiteSettings();
  const [order, setOrder] = useState<Order | null>(null);

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem("jr-last-order");
      if (raw) {
        const parsed = JSON.parse(raw) as Order;
        if (!code || parsed.code === code) setOrder(parsed);
      }
    } catch {}
  }, [code]);

  const displayCode = order?.code || code;
  return (
    <div className="mx-auto max-w-xl px-4 py-16 sm:py-24 text-center">
      <CheckCircle2 size={64} className="mx-auto text-brand" />
      <h1 className="mt-4 font-display text-3xl font-extrabold tracking-tight">Order Placed!</h1>
      {displayCode ? (
        <p className="mt-3 leading-relaxed text-ink/70">
          Thank you{order ? `, ${order.customer}` : ""}. Your order{" "}
          <span className="font-bold text-brand">{displayCode}</span>
          {order ? (
            <>
              {" "}is confirmed for <span className="font-bold">{taka(order.total)}</span> ({order.payment}).
              We will call {order.phone} to confirm before dispatch.
            </>
          ) : (
            " is confirmed. We will call you to confirm before dispatch."
          )}
        </p>
      ) : (
        <p className="mt-3 text-ink/70">Your order is confirmed. We will call you to confirm before dispatch.</p>
      )}
      {(settings.phone || settings.whatsappNumber) && (
        <p className="mt-5 text-sm text-ink/65">
          If you have any questions, contact us:{" "}
          {settings.phone && <a className="font-bold text-accent" href={`tel:${settings.phone.replace(/[^+\d]/g, "")}`}>{settings.phone}</a>}
          {settings.phone && settings.whatsappNumber && " · "}
          {settings.whatsappNumber && (
            <a className="font-bold text-accent" target="_blank" rel="noreferrer"
              href={`https://wa.me/${settings.whatsappNumber.replace(/[^\d]/g, "").replace(/^0/, "880")}`}>
              WhatsApp {settings.whatsappNumber}
            </a>
          )}
        </p>
      )}
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link
          href={displayCode ? `/track?code=${encodeURIComponent(displayCode)}` : "/track"}
          className="flex items-center gap-2 rounded-lg bg-brand px-5 py-3 font-semibold text-white"
        >
          <PackageSearch size={18} /> Track Order
        </Link>
        <Link href="/shop" className="rounded-lg border border-black/20 bg-white px-5 py-3 font-semibold">
          Continue Shopping
        </Link>
        {user && (
          <Link href="/account/orders" className="rounded-lg border border-black/20 bg-white px-5 py-3 font-semibold">
            My Orders
          </Link>
        )}
      </div>
    </div>
  );
}

export default function CheckoutSuccessPage() {
  return (
    <Suspense fallback={<p className="py-24 text-center text-ink/50">Loading…</p>}>
      <Success />
    </Suspense>
  );
}
