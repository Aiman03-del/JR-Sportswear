"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight, Clock, MessageSquare, Package, Plus, Settings, ShoppingBag, Store, TrendingUp, Users,
} from "../../components/icons";
import { taka, type Order, type Product } from "@/lib/types";
import { fetchOrders, fetchProducts, getProfiles } from "@/lib/api";
import StatusBadge from "@/components/admin/StatusBadge";
import { useAuth } from "@/lib/auth";
import {
  btnPrimary, Card, CardHeader, EmptyState, ErrorBanner, PageHeader, SkeletonRows,
} from "@/components/admin/ui";

export default function AdminDashboardPage() {
  const { isStaff } = useAuth();
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [userCount, setUserCount] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([
      fetchProducts(),
      fetchOrders(),
      getProfiles({ page: 1, pageSize: 1 }).catch(() => null),
    ])
      .then(([p, o, u]) => {
        setProducts(p);
        setOrders(o);
        setUserCount(u && u.available ? u.total : null);
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Could not load data from Supabase."))
      .finally(() => setLoading(false));
  }, []);

  const revenue = orders.filter((o) => o.status !== "cancelled").reduce((s, o) => s + o.total, 0);
  const pending = orders.filter((o) => o.status === "pending").length;
  const outOfStock = products.filter((p) => p.stock <= 0).length;

  const allStats = [
    {
      icon: TrendingUp, label: "Total Revenue", value: taka(revenue),
      note: "Excluding cancelled orders", chip: "bg-brand-light text-brand",
    },
    {
      icon: ShoppingBag, label: "Total Orders", value: String(orders.length),
      note: orders.length ? "All time" : "No orders yet", chip: "bg-blue-50 text-blue-700",
    },
    {
      icon: Clock, label: "Pending Orders", value: String(pending),
      note: pending ? "Needs your attention" : "All caught up",
      chip: pending ? "bg-amber-50 text-amber-700" : "bg-green-50 text-green-700",
    },
    {
      icon: Users, label: "Total Users", value: userCount === null ? "—" : String(userCount),
      note: userCount === null ? "Run latest schema to enable" : "Registered accounts",
      chip: "bg-violet-50 text-violet-700",
    },
    {
      icon: Package, label: "Products", value: String(products.length),
      note: outOfStock ? `${outOfStock} out of stock` : "Live on the storefront",
      chip: "bg-red-50 text-accent",
    },
  ];

  const quickActions = [
    { href: "/admin/products/new", icon: Plus, title: "Add a product", text: "Upload a jersey photo and set its price." },
    { href: "/admin/orders", icon: ShoppingBag, title: "Manage orders", text: pending ? `${pending} order${pending > 1 ? "s" : ""} waiting for confirmation.` : "Review and update order statuses." },
    { href: "/", icon: Store, title: "View storefront", text: "See the shop exactly as customers see it." },
    { href: "/admin/users", icon: Users, title: "Manage users", text: "See customers and block misbehaving accounts." },
    { href: "/admin/reviews", icon: MessageSquare, title: "Moderate reviews", text: "Approve or reject customer reviews." },
    { href: "/admin/settings", icon: Settings, title: "Store settings", text: "Admin account, delivery charges and setup." },
  ];
  const stats = isStaff
    ? allStats.filter((s) => !["Total Revenue", "Total Users"].includes(s.label))
    : allStats;
  const visibleActions = isStaff
    ? quickActions.filter((a) => !["/admin/users", "/admin/settings"].includes(a.href))
    : quickActions;

  return (
    <>
      <PageHeader
        title={isStaff ? "Staff Dashboard" : "Dashboard"}
        subtitle="Your store at a glance — real products and orders from Supabase."
        action={
          <Link href="/admin/products/new" className={btnPrimary}>
            <Plus size={17} aria-hidden /> Add Product
          </Link>
        }
      />
      {error && <ErrorBanner message={error} />}

      {/* Stat cards */}
      <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-5">
        {stats.map(({ icon: Icon, label, value, note, chip }) => (
          <Card key={label} className="p-4 sm:p-5">
            <div className="flex items-start justify-between gap-3">
              <span className={`flex h-11 w-11 items-center justify-center rounded-xl ${chip}`}>
                <Icon size={20} aria-hidden />
              </span>
            </div>
            <p className="mt-4 font-display text-[22px] sm:text-[28px] font-black leading-none tracking-tight">
              {loading ? "—" : value}
            </p>
            <p className="mt-1.5 text-sm font-semibold text-ink/70">{label}</p>
            <p className="mt-0.5 text-xs text-ink/45">{note}</p>
          </Card>
        ))}
      </div>

      <div className="mt-6 grid items-start gap-6 xl:grid-cols-3">
        {/* Recent orders */}
        <Card className="overflow-hidden xl:col-span-2">
          <CardHeader
            title="Recent Orders"
            subtitle="Latest customer orders"
            action={
              <Link href="/admin/orders" className="inline-flex items-center gap-1 text-sm font-bold text-brand hover:underline">
                View all <ArrowRight size={15} aria-hidden />
              </Link>
            }
          />
          {loading ? (
            <SkeletonRows rows={3} />
          ) : orders.length === 0 ? (
            <EmptyState
              icon={<ShoppingBag size={28} aria-hidden />}
              title="No orders yet"
              text="When a customer checks out, their order will appear here for you to confirm and ship."
              actionHref="/admin/products/new"
              actionLabel="Add your first product"
            />
          ) : (
            <>
              {/* Table on sm+ */}
              <div className="scrollbar-theme hidden overflow-x-auto sm:block">
                <table className="w-full min-w-[540px] text-left text-sm">
                  <thead className="border-b border-black/[0.06] bg-sand/70 text-[11px] uppercase tracking-wider text-ink/45">
                    <tr>
                      <th scope="col" className="px-5 py-3 font-bold">Order</th>
                      <th scope="col" className="px-5 py-3 font-bold">Customer</th>
                      <th scope="col" className="px-5 py-3 font-bold">Date</th>
                      <th scope="col" className="px-5 py-3 text-right font-bold">Total</th>
                      <th scope="col" className="px-5 py-3 font-bold">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders.slice(0, 5).map((o) => (
                      <tr key={o.id} className="border-b border-black/[0.04] transition last:border-0 hover:bg-sand/50">
                        <td className="px-5 py-3.5 font-bold text-brand">{o.code}</td>
                        <td className="px-5 py-3.5">
                          <span className="block font-medium">{o.customer}</span>
                          <span className="block text-xs text-ink/45">{o.phone}</span>
                        </td>
                        <td className="px-5 py-3.5 text-ink/60">{o.date}</td>
                        <td className="px-5 py-3.5 text-right font-bold">{taka(o.total)}</td>
                        <td className="px-5 py-3.5"><StatusBadge status={o.status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {/* Cards on phones */}
              <ul className="divide-y divide-black/[0.05] sm:hidden">
                {orders.slice(0, 5).map((o) => (
                  <li key={o.id} className="flex items-center justify-between gap-3 px-5 py-4">
                    <span className="min-w-0">
                      <span className="block font-bold text-brand">{o.code}</span>
                      <span className="block truncate text-sm text-ink/60">{o.customer} · {o.date}</span>
                    </span>
                    <span className="shrink-0 text-right">
                      <span className="block font-bold">{taka(o.total)}</span>
                      <StatusBadge status={o.status} />
                    </span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </Card>

        {/* Quick actions */}
        <Card className="overflow-hidden">
          <CardHeader title="Quick Actions" subtitle="Jump straight to common tasks" />
          <ul className="divide-y divide-black/[0.05]">
            {visibleActions.map(({ href, icon: Icon, title, text }) => (
              <li key={href + title}>
                <Link
                  href={href}
                  className="group flex items-center gap-3.5 px-5 py-4 transition hover:bg-sand/60 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-brand/20"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-light text-brand">
                    <Icon size={18} aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-bold">{title}</span>
                    <span className="block truncate text-xs text-ink/50">{text}</span>
                  </span>
                  <ArrowRight size={16} className="shrink-0 text-ink/30 transition group-hover:translate-x-0.5 group-hover:text-brand" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </>
  );
}
