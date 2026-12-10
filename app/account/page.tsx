"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LayoutDashboard, LogOut, PackageSearch, ShieldCheck, ShoppingBag } from "lucide-react";
import { motion } from "framer-motion";
import { useAuth, userAvatarUrl, userDisplayName } from "@/lib/auth";
import { fetchMyOrders } from "@/lib/api";
import { statusLabel, taka, type Order } from "@/lib/types";

export default function AccountPage() {
  const { user, loading, isAdmin, signOut } = useAuth();
  const router = useRouter();
  const [orders, setOrders] = useState<Order[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user) return;
    setOrdersLoading(true);
    fetchMyOrders(user.id)
      .then(setOrders)
      .catch((e) => setError(e instanceof Error ? e.message : "Could not load your orders."))
      .finally(() => setOrdersLoading(false));
  }, [user]);

  if (loading)
    return <p className="py-24 text-center font-medium text-ink/50">Loading your account…</p>;

  if (!user)
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <ShoppingBag size={44} className="mx-auto text-brand/40" />
        <h1 className="mt-4 font-display text-2xl font-extrabold tracking-tight">You are not logged in</h1>
        <p className="mt-2 text-sm leading-relaxed text-ink/60">
          Log in with Google or email to see your orders here. You can still shop and
          check out as a guest without an account.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link href="/login?next=/account" className="rounded-lg bg-brand px-5 py-2.5 font-semibold text-white">Log In</Link>
          <Link href="/signup?next=/account" className="rounded-lg border border-black/20 bg-white px-5 py-2.5 font-semibold">Create Account</Link>
        </div>
      </div>
    );

  const avatar = userAvatarUrl(user);
  const name = userDisplayName(user);
  const provider = user.app_metadata?.provider === "google" ? "Google" : "Email";

  const onSignOut = async () => {
    await signOut();
    router.push("/");
    router.refresh();
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:py-14">
      <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}>
        <div className="flex flex-wrap items-center gap-4 rounded-3xl border border-black/[0.06] bg-white p-6 shadow-card">
          {avatar ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={avatar} alt="" className="h-16 w-16 rounded-full object-cover" referrerPolicy="no-referrer" />
          ) : (
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-brand font-display text-xl font-black text-white">
              {name.slice(0, 1).toUpperCase()}
            </span>
          )}
          <div className="min-w-0 flex-1">
            <h1 className="truncate font-display text-2xl font-extrabold tracking-tight">{name}</h1>
            <p className="truncate text-sm text-ink/60">{user.email}</p>
            <p className="mt-1 flex flex-wrap items-center gap-2 text-xs font-semibold">
              <span className="rounded-full bg-brand-light px-2.5 py-1 text-brand">Signed in with {provider}</span>
              {isAdmin && (
                <span className="flex items-center gap-1 rounded-full bg-accent px-2.5 py-1 text-white">
                  <ShieldCheck size={12} /> Admin
                </span>
              )}
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            {isAdmin && (
              <Link href="/admin" className="flex items-center gap-2 rounded-lg bg-accent px-4 py-2.5 text-sm font-bold text-white transition hover:bg-accent-dark">
                <LayoutDashboard size={16} /> Admin Panel
              </Link>
            )}
            <button onClick={onSignOut}
              className="flex items-center gap-2 rounded-lg border border-black/20 bg-white px-4 py-2.5 text-sm font-bold transition hover:border-accent hover:text-accent">
              <LogOut size={16} /> Log Out
            </button>
          </div>
        </div>

        <h2 className="mt-10 font-display text-xl font-extrabold tracking-tight">My Orders</h2>
        {error && <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-accent">{error}</p>}
        {ordersLoading ? (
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
              <Link href="/#shop" className="rounded-lg bg-brand px-5 py-2.5 font-semibold text-white">Shop Jerseys</Link>
              <Link href="/track" className="rounded-lg border border-black/20 bg-white px-5 py-2.5 font-semibold">Track Order</Link>
            </div>
          </div>
        ) : (
          <div className="mt-4 space-y-4">
            {orders.map((o) => (
              <div key={o.id} className="rounded-2xl border border-black/[0.06] bg-white p-5 shadow-card">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-extrabold">{o.code}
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
      </motion.div>
    </div>
  );
}
