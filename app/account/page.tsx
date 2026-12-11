"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Ban,
  Heart,
  PackageSearch,
  Settings,
  ShoppingBag,
  Sparkles,
  Truck,
} from "../../components/icons";
import { useAuth } from "@/lib/auth";
import { fetchMyOrders, getMyProfile } from "@/lib/api";
import { useShop } from "@/lib/store";
import { SectionHeader, Skeleton } from "@/components/account/AccountUI";
import MyCouponsCard from "@/components/account/MyCouponsCard";

export default function AccountOverviewPage() {
  const { user } = useAuth();
  const { cartCount, wishlist } = useShop();
  const [orderCount, setOrderCount] = useState<number | null>(null);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [blocked, setBlocked] = useState(false);

  useEffect(() => {
    if (!user) return;
    getMyProfile(user.id).then((p) => setBlocked(Boolean(p?.isBlocked))).catch(() => {});
    fetchMyOrders(user.id)
      .then((o) => setOrderCount(o.length))
      .catch(() => setOrderCount(null))
      .finally(() => setOrdersLoading(false));
  }, [user]);

  const stats = [
    {
      label: "Orders",
      value: ordersLoading ? null : orderCount ?? 0,
      href: "/account/orders",
      accent: "from-cyan to-cyan-dark",
    },
    {
      label: "Wishlist",
      value: wishlist.length,
      href: "/wishlist",
      accent: "from-accent to-pink",
    },
    {
      label: "Cart Items",
      value: cartCount,
      href: "/cart",
      accent: "from-gold to-yellow-dark",
    },
  ];

  const cards = [
    {
      href: "/account/orders",
      icon: PackageSearch,
      title: "My Orders",
      note:
        orderCount === null
          ? "Orders placed while logged in"
          : `${orderCount} order${orderCount !== 1 ? "s" : ""} on this account`,
      tile: "bg-cyan-light text-cyan-dark group-hover:bg-cyan group-hover:text-white",
    },
    {
      href: "/wishlist",
      icon: Heart,
      title: "My Wishlist",
      note: `${wishlist.length} saved jersey${wishlist.length !== 1 ? "s" : ""}`,
      tile: "bg-pink-light text-accent group-hover:bg-accent group-hover:text-white",
    },
    {
      href: "/cart",
      icon: ShoppingBag,
      title: "My Cart",
      note: `${cartCount} item${cartCount !== 1 ? "s" : ""} in your cart`,
      tile: "bg-yellow-light text-yellow-dark group-hover:bg-gold group-hover:text-brand",
    },
    {
      href: "/account/settings",
      icon: Settings,
      title: "Settings",
      note: "Name, phone and password",
      tile: "bg-sand text-ink/70 group-hover:bg-brand group-hover:text-white",
    },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className="space-y-6"
    >
      {blocked && (
        <p
          role="alert"
          className="flex gap-2.5 rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm font-medium text-red-700"
        >
          <Ban size={19} className="shrink-0" aria-hidden />
          Your account is blocked — you cannot place orders or post reviews. Contact the store if you think this is a mistake.
        </p>
      )}

      <SectionHeader eyebrow="Dashboard" title="Overview" note="Everything on your account, at a glance." />

      {/* Stat strip */}
      <div className="grid grid-cols-3 gap-3 sm:gap-4">
        {stats.map(({ label, value, href, accent }) => (
          <Link
            key={label}
            href={href}
            className="group relative overflow-hidden rounded-[20px] border border-black/[0.06] bg-white p-4 shadow-card transition hover:-translate-y-0.5 hover:shadow-lift sm:p-5"
          >
            <span className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${accent}`} aria-hidden />
            {value === null ? (
              <Skeleton className="h-8 w-10 sm:h-10" />
            ) : (
              <span className="sport-heading block text-3xl text-ink sm:text-4xl">{value}</span>
            )}
            <span className="mt-1 block text-[11px] font-black uppercase tracking-[0.16em] text-ink/45">
              {label}
            </span>
          </Link>
        ))}
      </div>

      {/* Quick cards */}
      <div className="grid gap-4 sm:grid-cols-2">
        {cards.map(({ href, icon: Icon, title, note, tile }) => (
          <Link
            key={href}
            href={href}
            className="group flex items-start gap-4 rounded-[22px] border border-black/[0.06] bg-white p-5 shadow-card transition hover:-translate-y-0.5 hover:shadow-lift sm:p-6"
          >
            <span className={`shrink-0 rounded-2xl p-3 transition ${tile}`}>
              <Icon size={22} aria-hidden />
            </span>
            <span className="min-w-0 flex-1">
              <span className="sport-heading block text-lg text-ink">{title}</span>
              <span className="mt-1 block text-sm text-ink/55">{note}</span>
            </span>
            <ArrowRight
              size={18}
              aria-hidden
              className="mt-1 shrink-0 text-ink/25 transition group-hover:translate-x-1 group-hover:text-accent"
            />
          </Link>
        ))}
      </div>

      {/* Personal coupons */}
      {user?.email && <MyCouponsCard email={user.email} />}

      {/* Custom jersey CTA */}
      <section className="relative overflow-hidden rounded-[24px] bg-brand p-6 shadow-lift sm:p-8">
        <div className="speed-lines pointer-events-none absolute inset-0" aria-hidden />
        <div
          className="pointer-events-none absolute -right-14 -top-20 h-52 w-52 rounded-full bg-accent/30 blur-3xl"
          aria-hidden
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/logo.png"
          alt=""
          aria-hidden
          className="pointer-events-none absolute -bottom-6 right-4 hidden h-36 w-36 object-contain opacity-90 sm:block"
        />
        <div className="relative max-w-md">
          <p className="flex items-center gap-2 text-[11px] font-black uppercase tracking-[0.22em] text-gold">
            <Sparkles size={14} aria-hidden /> Make it yours
          </p>
          <h3 className="sport-heading mt-2 text-2xl leading-tight text-white sm:text-3xl">
            Your name. Your number.
          </h3>
          <p className="mt-2 text-sm leading-relaxed text-white/65">
            Build a custom jersey with your own name and number, then check out in minutes.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link
              href="/custom-jersey"
              className="slash inline-flex items-center gap-2 bg-accent py-3 pl-6 pr-8 text-sm font-black uppercase tracking-wide text-white transition hover:bg-accent-dark"
            >
              Custom Jersey <ArrowRight size={16} aria-hidden />
            </Link>
            <Link
              href="/track"
              className="inline-flex items-center gap-2 rounded-full border border-white/25 px-5 py-3 text-sm font-bold text-white transition hover:border-cyan hover:text-cyan"
            >
              <Truck size={16} aria-hidden /> Track Order
            </Link>
          </div>
        </div>
      </section>
    </motion.div>
  );
}
