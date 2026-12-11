"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CalendarDays, ChevronDown, ExternalLink, Loader2, Mail, MapPin, MessageSquare, Phone, PhoneCall, Save, Search, SearchX, ShoppingBag, Trash2, Truck, User, Wallet, WhatsappIcon,
} from "../../../components/icons";
import { ORDER_STATUSES, statusLabel, taka, type Order, type OrderStatus } from "@/lib/types";
import { deleteOrder, fetchOrdersPage, notifyOrderStatusEmail, updateOrderCourier, updateOrderStatus } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import Pagination from "@/components/admin/Pagination";
import StatusBadge from "@/components/admin/StatusBadge";
import { AppSelect } from "@/components/ui/app-select";
import { Card, EmptyState, ErrorBanner, inputCls, PageHeader, SkeletonRows } from "@/components/admin/ui";
import { toast } from "sonner";
import { IconTip } from "@/components/ui/tooltip";

type Filter = "all" | OrderStatus;

export default function AdminOrdersPage() {
  const { isAdmin } = useAuth(); // delete is admin-only, never staff
  const [toDelete, setToDelete] = useState<Order | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [total, setTotal] = useState(0);
  const [pendingCount, setPendingCount] = useState(0);
  const [statusCounts, setStatusCounts] = useState<Record<string, number>>({});
  // Deep link from the order email: /admin/orders?code=JR-123456
  const [highlightCode, setHighlightCode] = useState("");
  useEffect(() => {
    const code = new URLSearchParams(window.location.search).get("code")?.trim();
    if (code) {
      setHighlightCode(code);
      setQuery(code); // server search finds it regardless of page/status
      setFilter("all");
      setPage(1);
    }
  }, []);
  // Auto-expand + scroll to the deep-linked order once it loads.
  useEffect(() => {
    if (!highlightCode || loading) return;
    const match = orders.find((o) => o.code.toLowerCase() === highlightCode.toLowerCase());
    if (!match) return;
    setExpanded((prev) => new Set(prev).add(match.id));
    const t = setTimeout(() => {
      document.getElementById(`order-${match.code}`)
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 150);
    return () => clearTimeout(t);
  }, [highlightCode, orders, loading]);
  const clearDeepLink = () => {
    setHighlightCode("");
    setQuery("");
    setPage(1);
    window.history.replaceState(null, "", window.location.pathname);
  };

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchOrdersPage({ page, pageSize, search: query, status: filter });
      setOrders(res.rows);
      setTotal(res.total);
      setPendingCount(res.pending);
      setStatusCounts(res.statusCounts);
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load orders.");
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, query, filter]);

  useEffect(() => {
    const t = setTimeout(load, query ? 350 : 0);
    return () => clearTimeout(t);
  }, [load, query]);

  const changeStatus = async (order: Order, status: OrderStatus) => {
    if (status === order.status) return;
    setOrders((prev) => prev.map((o) => (o.id === order.id ? { ...o, status } : o)));
    try {
      await updateOrderStatus(order.id, status);
      toast.success("Order status updated", { description: `${order.code} is now ${statusLabel(status)}.` });
      // Email the customer (fire-and-forget; toast reports the result).
      if (status !== "pending") {
        void notifyOrderStatusEmail({ id: order.id, status }).then((res) => {
          if (res.sent)
            toast.success("Customer emailed", { description: `${order.code} ${statusLabel(status)} email sent to ${order.email}.` });
          else if (res.skipped === "no_customer_email")
            toast.info("No customer email", { description: `${order.code} has no email — use WhatsApp, call or SMS instead.` });
          else if (!res.configured)
            toast.info("Email not configured", { description: "SMTP env vars are not set, so no status email was sent." });
          else if (!res.skipped)
            toast.error("Status email failed", { description: `${order.code} status saved, but the customer email could not be sent.` });
        });
      }
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Could not update the order status.";
      setError(msg);
      toast.error("Status update failed", { description: msg });
      load();
    }
  };

  const removeOrder = async () => {
    if (!toDelete || deleting) return;
    setDeleting(true);
    try {
      await deleteOrder(toDelete.id);
      toast.success("Order deleted", { description: `${toDelete.code} has been permanently removed.` });
      setToDelete(null);
      if (orders.length === 1 && page > 1) setPage(page - 1);
      else load();
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Could not delete the order.";
      setError(msg);
      toast.error("Delete failed", { description: msg });
    } finally {
      setDeleting(false);
    }
  };

  const [courierDrafts, setCourierDrafts] = useState<Record<string, { courierName: string; trackingId: string; trackingUrl: string }>>({});
  const [savingCourier, setSavingCourier] = useState<string | null>(null);
  const courierOf = (o: Order) =>
    courierDrafts[o.id] ?? {
      courierName: o.courierName ?? "",
      trackingId: o.trackingId ?? "",
      trackingUrl: o.trackingUrl ?? "",
    };
  const saveCourier = async (o: Order) => {
    if (savingCourier) return;
    setSavingCourier(o.id);
    try {
      const draft = courierOf(o);
      await updateOrderCourier(o.id, draft);
      setOrders((prev) => prev.map((x) => (x.id === o.id ? { ...x, ...draft } : x)));
      toast.success("Courier tracking saved", { description: o.code });
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Could not save courier tracking.";
      toast.error("Save failed", { description: msg });
    } finally {
      setSavingCourier(null);
    }
  };

  // Free customer contact: WhatsApp (wa.me, admin taps send — automatic
  // WhatsApp needs a paid Business API), phone call, and SMS, all with a
  // prefilled status message.
  const contactLinks = (o: Order) => {
    const digits = o.phone.replace(/\D/g, "");
    const intl = digits.startsWith("0") ? `880${digits.slice(1)}` : digits;
    const track = `${window.location.origin}/track?code=${encodeURIComponent(o.code)}`;
    const msg =
      `Hello ${o.customer}, your JR Sportswear order ${o.code} is now ${statusLabel(o.status)}. ` +
      `Total ${taka(o.total)} (${o.payment}). Track your order: ${track}`;
    return {
      whatsapp: `https://wa.me/${intl}?text=${encodeURIComponent(msg)}`,
      call: `tel:${o.phone}`,
      sms: `sms:${o.phone}?body=${encodeURIComponent(msg)}`,
    };
  };

  const toggleItems = (id: string) =>
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const pending = pendingCount;
  const counts = useMemo(() => {
    const c = new Map<Filter, number>();
    c.set("all", Object.values(statusCounts).reduce((a, b) => a + b, 0));
    for (const st of ORDER_STATUSES) c.set(st, statusCounts[st] ?? 0);
    return c;
  }, [statusCounts]);

  const filtered = orders; // searched/filtered/paginated server-side

  const chips: { value: Filter; label: string }[] = [
    { value: "all", label: "All" },
    ...ORDER_STATUSES.map((s) => ({ value: s as Filter, label: statusLabel(s) })),
  ];

  return (
    <>
      <PageHeader
        title={
          <>
            Orders
            {pending > 0 && (
              <span className="ml-3 rounded-full bg-accent px-2.5 py-1 align-middle text-xs font-bold text-white">
                {pending} pending
              </span>
            )}
          </>
        }
        subtitle="Change a status — customers see it instantly on the Track Order page and in My Orders."
      />
      {error && <ErrorBanner message={error} />}
      {highlightCode && (
        <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl border border-accent/30 bg-pink-light px-4 py-3 text-sm font-semibold text-accent-dark">
          Showing order {highlightCode} from the email link.
          <button type="button" onClick={clearDeepLink}
            className="ml-auto rounded-lg bg-white px-3 py-1.5 text-xs font-bold text-brand shadow-sm transition hover:text-accent">
            Show all orders
          </button>
        </div>
      )}

      {/* Filter chips + search */}
      <div className="mt-6 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter orders by status">
          {chips.map(({ value, label }) => {
            const active = filter === value;
            return (
              <button
                key={value}
                onClick={() => { setFilter(value); setPage(1); }}
                aria-pressed={active}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-bold shadow-sm transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand/20 ${
                  active
                    ? "bg-brand text-white"
                    : "border border-black/10 bg-white text-ink/65 hover:border-brand/40 hover:text-brand"
                }`}
              >
                {label}
                <span className={`rounded-full px-1.5 text-xs ${active ? "bg-white/20" : "bg-sand text-ink/50"}`}>
                  {counts.get(value) ?? 0}
                </span>
              </button>
            );
          })}
        </div>
        <div className="relative w-full lg:max-w-xs">
          <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink/35" aria-hidden />
          <input
            value={query}
            onChange={(e) => { setQuery(e.target.value); setPage(1); }}
            type="search"
            placeholder="Search code, customer or phone…"
            aria-label="Search orders"
            className={`${inputCls} pl-10`}
          />
        </div>
      </div>

      <div className="mt-5 space-y-4">
        {loading ? (
          <Card className="overflow-hidden"><SkeletonRows /></Card>
        ) : total === 0 && !query && filter === "all" ? (
          <Card>
            <EmptyState
              icon={<ShoppingBag size={28} aria-hidden />}
              title="No orders yet"
              text="Customer orders from checkout will appear here, ready to confirm, ship and deliver."
            />
          </Card>
        ) : filtered.length === 0 ? (
          <Card>
            <EmptyState
              icon={<SearchX size={28} aria-hidden />}
              title="No orders match"
              text="Try a different status filter or search term."
            />
          </Card>
        ) : (
          filtered.map((o) => {
            const open = expanded.has(o.id);
            const itemCount = o.items.reduce((s, it) => s + it.qty, 0);
            const highlighted = highlightCode !== "" && o.code.toLowerCase() === highlightCode.toLowerCase();
            return (
              <div key={o.id} id={`order-${o.code}`}
                className={highlighted ? "rounded-2xl ring-4 ring-accent/50" : undefined}>
              <Card className="overflow-hidden">
                {/* Order header */}
                <div className="flex flex-wrap items-center gap-x-4 gap-y-3 border-b border-black/[0.06] bg-sand/50 px-5 py-4">
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-2.5">
                      <span className="font-display text-base font-extrabold tracking-tight text-brand">{o.code}</span>
                      <StatusBadge status={o.status} />
                    </p>
                    <p className="mt-1 flex items-center gap-1.5 text-xs text-ink/50">
                      <CalendarDays size={13} aria-hidden /> {o.date}
                      <span aria-hidden>·</span> {itemCount} item{itemCount !== 1 ? "s" : ""}
                    </p>
                  </div>
                  <div className="ml-auto flex flex-wrap items-center justify-end gap-3">
                    <p className="text-right">
                      <span className="block text-[11px] font-bold uppercase tracking-wider text-ink/40">Total</span>
                      <span className="font-display text-lg font-extrabold leading-none">{taka(o.total)}</span>
                    </p>
                    <label className="text-xs font-bold text-ink/50">
                      <span className="sr-only">Status for order {o.code}</span>
                      <AppSelect
                        value={o.status}
                        onValueChange={(v) => changeStatus(o, v as OrderStatus)}
                        aria-label={`Status for order ${o.code}`}
                        className="w-40 font-bold"
                        options={ORDER_STATUSES.map((s) => ({ value: s, label: statusLabel(s) }))}
                      />
                    </label>
                    {isAdmin && (
                      <IconTip label="Delete order (admin only)">
                        <button
                          type="button"
                          onClick={() => setToDelete(o)}
                          aria-label={`Delete order ${o.code}`}
                          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-red-200 bg-white text-red-600 transition hover:bg-red-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-red-100"
                        >
                          <Trash2 size={15} aria-hidden />
                        </button>
                      </IconTip>
                    )}
                  </div>
                </div>

                {/* Customer details */}
                <dl className="grid gap-x-6 gap-y-2.5 px-5 py-4 text-sm sm:grid-cols-2 xl:grid-cols-4">
                  <div className="flex items-start gap-2.5">
                    <User size={16} className="mt-0.5 shrink-0 text-brand/60" aria-hidden />
                    <span><dt className="text-xs font-bold uppercase tracking-wide text-ink/40">Customer</dt>
                    <dd className="font-semibold">{o.customer}</dd></span>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <Phone size={16} className="mt-0.5 shrink-0 text-brand/60" aria-hidden />
                    <span><dt className="text-xs font-bold uppercase tracking-wide text-ink/40">Phone</dt>
                    <dd><a href={`tel:${o.phone}`} className="font-semibold text-brand hover:underline">{o.phone}</a></dd></span>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <MapPin size={16} className="mt-0.5 shrink-0 text-brand/60" aria-hidden />
                    <span><dt className="text-xs font-bold uppercase tracking-wide text-ink/40">Address</dt>
                    <dd className="text-ink/75">{o.address}{o.area ? ` · ${o.area}` : ""}</dd></span>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <Wallet size={16} className="mt-0.5 shrink-0 text-brand/60" aria-hidden />
                    <span><dt className="text-xs font-bold uppercase tracking-wide text-ink/40">Payment</dt>
                    <dd className="font-semibold">{o.payment}</dd>
                    {o.email && (
                      <dd className="mt-0.5 flex items-center gap-1 break-all text-xs text-ink/50">
                        <Mail size={12} aria-hidden /> {o.email}
                      </dd>
                    )}</span>
                  </div>
                </dl>

                {/* Items toggle */}
                <div className="border-t border-black/[0.06] px-5 py-3">
                  <IconTip label={open ? "Hide items" : `Show items (${itemCount})`}>
                    <button
                      onClick={() => toggleItems(o.id)}
                      aria-expanded={open}
                      aria-label={open ? `Hide items in order ${o.code}` : `Show items (${itemCount}) in order ${o.code}`}
                      className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-light text-brand transition hover:bg-brand hover:text-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand/20"
                    >
                      <ChevronDown size={17} aria-hidden className={`transition-transform ${open ? "rotate-180" : ""}`} />
                    </button>
                  </IconTip>
                  {open && (
                    <div className="mt-3 space-y-1.5 rounded-xl bg-sand/60 px-4 py-3.5 text-sm">
                      {o.items.map((it, i) => (
                        <p key={i} className="flex justify-between gap-4">
                          <span>{it.name} <span className="text-ink/50">(Size {it.size} × {it.qty})</span>
                            {it.customization && (
                              <span className="mt-1 block rounded-lg bg-pink-light px-2.5 py-2 text-xs font-semibold text-accent-dark">
                                Custom: {it.customization.summary}
                                {it.customization.logoUrl && <> · <a className="underline" href={it.customization.logoUrl} target="_blank" rel="noreferrer">Logo</a></>}
                                {it.customization.designImages && it.customization.designImages.length > 0 && (
                                  <span className="mt-2 flex flex-wrap gap-3">
                                    {it.customization.designImages.map((src, di) => (
                                      <span key={di} className="block">
                                        <IconTip label="Click to enlarge"><a href={src} target="_blank" rel="noreferrer" aria-label={`Enlarge customer ${di === 0 ? "front" : "back"} design image`}>
                                          {/* eslint-disable-next-line @next/next/no-img-element */}
                                          <img src={src} alt={`Customer ${di === 0 ? "front" : "back"} design`}
                                            className="h-28 w-28 rounded-lg border border-black/10 bg-white object-contain" />
                                        </a></IconTip>
                                        <span className="mt-1 flex items-center justify-between gap-2">
                                          <span className="font-extrabold uppercase">{di === 0 ? "Front" : "Back"}</span>
                                          <a className="underline" href={src} download={`jr-design-${o.code}-${di === 0 ? "front" : "back"}.jpg`}>
                                            Download
                                          </a>
                                        </span>
                                      </span>
                                    ))}
                                  </span>
                                )}
                                {it.customization.notes && (
                                  <span className="mt-2 block whitespace-pre-wrap rounded-md bg-white/70 px-2 py-1.5 font-medium text-ink/80">
                                    Notes: {it.customization.notes}
                                  </span>
                                )}
                                {it.customization.phone && (
                                  <span className="mt-1 block">
                                    Design phone: <a className="underline" href={`tel:${it.customization.phone}`}>{it.customization.phone}</a>
                                  </span>
                                )}
                              </span>
                            )}
                          </span>
                          <span className="shrink-0 font-semibold">{taka(it.price * it.qty)}</span>
                        </p>
                      ))}
                      <p className="flex justify-between gap-4 text-ink/60">
                        <span>Subtotal</span><span>{taka(o.subtotal)}</span>
                      </p>
                      {(o.discount ?? 0) > 0 && (
                        <p className="flex justify-between gap-4 font-semibold text-green-700">
                          <span>Coupon {o.couponCode}</span><span>-{taka(o.discount ?? 0)}</span>
                        </p>
                      )}
                      <p className="flex justify-between gap-4 text-ink/60">
                        <span>Delivery</span><span>{taka(o.deliveryCharge)}</span>
                      </p>
                      <p className="flex justify-between gap-4 border-t border-black/10 pt-2 font-extrabold text-brand">
                        <span>Total</span><span>{taka(o.total)}</span>
                      </p>
                    </div>
                  )}
                  {open && (
                    <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-black/[0.06] bg-white px-4 py-3.5">
                      <p className="mr-1 text-sm font-bold">Contact customer</p>
                      <IconTip label="WhatsApp customer (prefilled status message)">
                        <a href={contactLinks(o).whatsapp} target="_blank" rel="noreferrer"
                          aria-label={`WhatsApp ${o.customer} about order ${o.code}`}
                          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#25d366] text-white transition hover:brightness-95 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-green-200">
                          <WhatsappIcon size={17} aria-hidden />
                        </a>
                      </IconTip>
                      <IconTip label="Call customer">
                        <a href={contactLinks(o).call}
                          aria-label={`Call ${o.customer} at ${o.phone}`}
                          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand text-white transition hover:bg-brand-dark focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand/20">
                          <PhoneCall size={16} aria-hidden />
                        </a>
                      </IconTip>
                      <IconTip label="SMS customer (prefilled status message)">
                        <a href={contactLinks(o).sms}
                          aria-label={`SMS ${o.customer} about order ${o.code}`}
                          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent text-white transition hover:brightness-95 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-pink-200">
                          <MessageSquare size={16} aria-hidden />
                        </a>
                      </IconTip>
                      <span className="text-xs text-ink/50">{o.phone}</span>
                    </div>
                  )}
                  {open && (
                    <div className="mt-3 rounded-xl border border-black/[0.06] bg-white px-4 py-3.5">
                      <p className="flex items-center gap-2 text-sm font-bold">
                        <Truck size={16} className="text-brand" aria-hidden /> Courier tracking
                        {o.trackingUrl && (
                          <a href={o.trackingUrl} target="_blank" rel="noreferrer"
                            className="ml-auto inline-flex items-center gap-1 text-xs font-bold text-brand hover:underline">
                            Open tracking <ExternalLink size={12} aria-hidden />
                          </a>
                        )}
                      </p>
                      <div className="mt-3 grid gap-2.5 sm:grid-cols-[1fr_1fr_1.4fr_auto]">
                        <input
                          value={courierOf(o).courierName}
                          onChange={(e) => setCourierDrafts((d) => ({ ...d, [o.id]: { ...courierOf(o), courierName: e.target.value } }))}
                          placeholder="Courier name (e.g. Pathao)" aria-label={`Courier name for ${o.code}`}
                          className="w-full rounded-lg border border-black/15 px-3 py-2.5 text-sm outline-none focus:border-brand"
                        />
                        <input
                          value={courierOf(o).trackingId}
                          onChange={(e) => setCourierDrafts((d) => ({ ...d, [o.id]: { ...courierOf(o), trackingId: e.target.value } }))}
                          placeholder="Tracking ID" aria-label={`Tracking ID for ${o.code}`}
                          className="w-full rounded-lg border border-black/15 px-3 py-2.5 text-sm outline-none focus:border-brand"
                        />
                        <input
                          value={courierOf(o).trackingUrl}
                          onChange={(e) => setCourierDrafts((d) => ({ ...d, [o.id]: { ...courierOf(o), trackingUrl: e.target.value } }))}
                          placeholder="Tracking URL (https://…)" aria-label={`Tracking URL for ${o.code}`}
                          className="w-full rounded-lg border border-black/15 px-3 py-2.5 text-sm outline-none focus:border-brand"
                        />
                        <IconTip label="Save courier tracking">
                          <button
                            type="button" onClick={() => saveCourier(o)}
                            disabled={savingCourier === o.id}
                            aria-label={`Save courier tracking for ${o.code}`}
                            className="inline-flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-lg bg-brand text-white transition hover:bg-brand-dark disabled:opacity-60 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand/20"
                          >
                            {savingCourier === o.id
                              ? <Loader2 size={16} className="animate-spin" aria-hidden />
                              : <Save size={16} aria-hidden />}
                          </button>
                        </IconTip>
                      </div>
                      <p className="mt-2 text-xs text-ink/50">Customers see this on the Track Order page and in My Orders.</p>
                    </div>
                  )}
                </div>
              </Card>
              </div>
            );
          })
        )}
        <Card className="overflow-hidden">
          <Pagination
            page={page}
            pageSize={pageSize}
            total={total}
            label="orders"
            onPageChange={setPage}
            onPageSizeChange={(n) => { setPageSize(n); setPage(1); }}
          />
        </Card>
      </div>

      <AlertDialog open={toDelete !== null} onOpenChange={(open) => { if (!open && !deleting) setToDelete(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this order?</AlertDialogTitle>
            <AlertDialogDescription>
              {toDelete ? <>Order {toDelete.code} ({toDelete.customer}, {taka(toDelete.total)}) will be permanently deleted. This cannot be undone.</> : null}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={deleting}
              onClick={(e) => { e.preventDefault(); removeOrder(); }}
            >
              {deleting ? <><Loader2 size={16} className="animate-spin" aria-hidden /> Deleting…</> : "Delete order"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
