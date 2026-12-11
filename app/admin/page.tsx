"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle, ArrowRight, BarChart, Clock, MessageSquare, Package, Pencil, Plus, Settings, ShoppingBag, Store, Tag, TrendingUp, Users,
} from "../../components/icons";
import { IconTip } from "@/components/ui/tooltip";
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
      fetchProducts(true),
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
    { href: "/admin/coupons", icon: Tag, title: "Coupons", text: "Create discount codes for checkout." },
    { href: "/admin/settings", icon: Settings, title: "Store settings", text: "Admin account, delivery charges and setup." },
  ];
  const stats = isStaff
    ? allStats.filter((s) => !["Total Revenue", "Total Users"].includes(s.label))
    : allStats;
  // Low stock: 5 or fewer left (out of stock first).
  const lowStock = products
    .filter((p) => p.stock <= 5)
    .sort((a, b) => a.stock - b.stock)
    .slice(0, 8);

  // Sales report: last 14 days (cancelled excluded), CSS bars.
  const salesDays = Array.from({ length: 14 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (13 - i));
    const key = d.toISOString().slice(0, 10);
    const dayOrders = orders.filter((o) => o.date === key && o.status !== "cancelled");
    return {
      key,
      label: d.toLocaleDateString("en-GB", { day: "numeric", month: "short" }),
      orders: dayOrders.length,
      revenue: dayOrders.reduce((sum, o) => sum + o.total, 0),
    };
  });
  const maxDayRevenue = Math.max(1, ...salesDays.map((d) => d.revenue));
  const sales14Revenue = salesDays.reduce((s, d) => s + d.revenue, 0);
  const sales14Orders = salesDays.reduce((s, d) => s + d.orders, 0);

  // Top products by quantity sold (cancelled excluded).
  const topProducts = (() => {
    const byName = new Map<string, { qty: number; revenue: number }>();
    for (const o of orders) {
      if (o.status === "cancelled") continue;
      for (const it of o.items) {
        const cur = byName.get(it.name) ?? { qty: 0, revenue: 0 };
        cur.qty += it.qty;
        cur.revenue += it.price * it.qty;
        byName.set(it.name, cur);
      }
    }
    return Array.from(byName.entries())
      .map(([name, v]) => ({ name, ...v }))
      .sort((a, b) => b.qty - a.qty || b.revenue - a.revenue)
      .slice(0, 5);
  })();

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
      {/* Sales report (admin) + low stock */}
      <div className="mt-6 grid items-start gap-6 xl:grid-cols-3">
        {!isStaff && (
          <Card className="overflow-hidden xl:col-span-2">
            <CardHeader
              title="Sales — Last 14 Days"
              subtitle={loading ? "Loading…" : `${sales14Orders} orders · ${taka(sales14Revenue)} revenue (cancelled excluded)`}
              action={<BarChart size={18} className="text-brand" aria-hidden />}
            />
            {loading ? (
              <SkeletonRows rows={3} />
            ) : (
              <div className="px-5 py-5">
                <div className="flex h-36 items-end gap-1.5 sm:gap-2" role="img"
                  aria-label={`Daily revenue, last 14 days. Total ${taka(sales14Revenue)} from ${sales14Orders} orders.`}>
                  {salesDays.map((d) => (
                    <div key={d.key} className="flex min-w-0 flex-1 flex-col items-center gap-1.5"
                      title={`${d.label}: ${d.orders} order${d.orders === 1 ? "" : "s"} · ${taka(d.revenue)}`}>
                      <span className="text-[10px] font-bold text-ink/45">
                        {d.revenue > 0 ? taka(d.revenue).replace("Tk ", "") : ""}
                      </span>
                      <div
                        className={`w-full rounded-t-md ${d.revenue > 0 ? "bg-gradient-to-t from-brand to-accent" : "bg-black/[0.07]"}`}
                        style={{ height: `${Math.max(4, Math.round((d.revenue / maxDayRevenue) * 96))}px` }}
                      />
                      <span className="w-full truncate text-center text-[10px] font-semibold text-ink/40">
                        {d.label.split(" ")[0]}
                      </span>
                    </div>
                  ))}
                </div>
                {topProducts.length > 0 && (
                  <div className="mt-5 border-t border-black/[0.06] pt-4">
                    <p className="text-xs font-bold uppercase tracking-wider text-ink/45">Top products</p>
                    <ul className="mt-2.5 space-y-2">
                      {topProducts.map((t, i) => (
                        <li key={t.name} className="flex items-center gap-3 text-sm">
                          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-brand-light text-xs font-extrabold text-brand">{i + 1}</span>
                          <span className="min-w-0 flex-1 truncate font-medium">{t.name}</span>
                          <span className="shrink-0 text-ink/55">{t.qty} sold</span>
                          <span className="shrink-0 font-bold">{taka(t.revenue)}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </Card>
        )}

        <Card className={`overflow-hidden ${isStaff ? "xl:col-span-3" : ""}`}>
          <CardHeader
            title="Low Stock Alert"
            subtitle="Products with 5 or fewer left"
            action={
              lowStock.length > 0 ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-700">
                  <AlertTriangle size={13} aria-hidden /> {lowStock.length}
                </span>
              ) : undefined
            }
          />
          {loading ? (
            <SkeletonRows rows={3} />
          ) : lowStock.length === 0 ? (
            <EmptyState
              icon={<Package size={28} aria-hidden />}
              title="Stock looks healthy"
              text="No product is at 5 or fewer. Low-stock items will appear here."
            />
          ) : (
            <ul className="divide-y divide-black/[0.05]">
              {lowStock.map((p) => (
                <li key={p.id} className="flex items-center gap-3 px-5 py-3.5">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">{p.name}</span>
                    <span className="block text-xs text-ink/50">{p.category}</span>
                  </span>
                  <span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide ${p.stock <= 0 ? "bg-red-50 text-accent" : "bg-amber-50 text-amber-700"}`}>
                    {p.stock <= 0 ? "Out of stock" : `${p.stock} left`}
                  </span>
                  <IconTip label="Edit product / restock">
                    <Link
                      href={`/admin/products/${p.id}/edit`}
                      aria-label={`Edit ${p.name} to restock`}
                      className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-black/10 bg-white text-ink/70 transition hover:text-brand focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand/20"
                    >
                      <Pencil size={15} aria-hidden />
                    </Link>
                  </IconTip>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

    </>
  );
}
