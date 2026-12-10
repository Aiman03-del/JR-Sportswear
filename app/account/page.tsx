"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Ban, Heart, PackageSearch, Settings, ShoppingBag } from "../../components/icons";
import { motion } from "framer-motion";
import { useAuth } from "@/lib/auth";
import { fetchMyOrders, getMyProfile } from "@/lib/api";
import { useShop } from "@/lib/store";

export default function AccountOverviewPage() {
  const { user } = useAuth();
  const { cartCount, wishlist } = useShop();
  const [orderCount, setOrderCount] = useState<number | null>(null);
  const [blocked, setBlocked] = useState(false);

  useEffect(() => {
    if (!user) return;
    getMyProfile(user.id).then((p) => setBlocked(Boolean(p?.isBlocked))).catch(() => {});
    fetchMyOrders(user.id)
      .then((o) => setOrderCount(o.length))
      .catch(() => setOrderCount(null));
  }, [user]);

  const cards = [
    {
      href: "/account/orders",
      icon: PackageSearch,
      title: "My Orders",
      note: orderCount === null ? "Orders placed while logged in" : `${orderCount} order${orderCount !== 1 ? "s" : ""} on this account`,
    },
    {
      href: "/wishlist",
      icon: Heart,
      title: "My Wishlist",
      note: `${wishlist.length} saved jersey${wishlist.length !== 1 ? "s" : ""}`,
    },
    {
      href: "/cart",
      icon: ShoppingBag,
      title: "My Cart",
      note: `${cartCount} item${cartCount !== 1 ? "s" : ""} in your cart`,
    },
    {
      href: "/account/settings",
      icon: Settings,
      title: "Settings",
      note: "Name, phone and password",
    },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className="grid gap-4 sm:grid-cols-2"
    >
      {blocked && (
        <p role="alert" className="flex gap-2.5 rounded-2xl bg-red-50 px-5 py-4 text-sm font-medium text-accent sm:col-span-2">
          <Ban size={19} className="shrink-0" aria-hidden />
          Your account is blocked — you cannot place orders or post reviews. Contact the store if you think this is a mistake.
        </p>
      )}
      {cards.map(({ href, icon: Icon, title, note }) => (
        <Link
          key={href}
          href={href}
          className="group rounded-2xl border border-black/[0.06] bg-white p-6 shadow-card transition hover:shadow-lift"
        >
          <span className="inline-block rounded-xl bg-brand-light p-2.5 text-brand transition group-hover:bg-brand group-hover:text-white">
            <Icon size={21} />
          </span>
          <span className="mt-3 block font-display text-lg font-extrabold">{title}</span>
          <span className="mt-1 block text-sm text-ink/60">{note}</span>
        </Link>
      ))}
    </motion.div>
  );
}
