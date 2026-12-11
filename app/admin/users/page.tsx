"use client";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import {
  Ban, CalendarDays, Loader2, Mail, Phone, Search, SearchX, ShieldCheck, UserCheck, Users,
} from "../../../components/icons";
import type { Profile } from "@/lib/types";
import { getProfiles, setUserBlocked } from "@/lib/api";
import { isAdminEmail } from "@/lib/site";
import Pagination from "@/components/admin/Pagination";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Card, EmptyState, ErrorBanner, inputCls, PageHeader, SkeletonRows,
} from "@/components/admin/ui";
import { IconTip } from "@/components/ui/tooltip";

type Filter = "all" | "active" | "blocked";

const joined = (iso: string) =>
  iso ? new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "—";

export default function AdminUsersPage() {
  const [users, setUsers] = useState<Profile[]>([]);
  const [total, setTotal] = useState(0);
  const [available, setAvailable] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [target, setTarget] = useState<Profile | null>(null); // block/unblock dialog
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getProfiles({ page, pageSize, search: query, filter });
      setUsers(res.rows);
      setTotal(res.total);
      setAvailable(res.available);
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load users.");
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, query, filter]);

  // Debounce search; search/filter/page-size always reset to page 1.
  useEffect(() => {
    const t = setTimeout(load, query ? 350 : 0);
    return () => clearTimeout(t);
  }, [load, query]);

  const blockedCount = users.filter((u) => u.isBlocked).length;
  const newThisMonth = users.filter((u) => {
    const d = new Date(u.createdAt);
    const now = new Date();
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  }).length;

  const confirmToggle = async () => {
    if (!target || busy) return;
    const block = !target.isBlocked;
    if (block && isAdminEmail(target.email)) {
      toast.error("Admin account cannot be blocked");
      setTarget(null);
      return;
    }
    setBusy(true);
    try {
      await setUserBlocked(target.id, block, reason);
      toast.success(block ? "User blocked" : "User unblocked", {
        description: block
          ? `${target.email} can no longer place orders or post reviews.`
          : `${target.email} can order and review again.`,
      });
      setTarget(null);
      setReason("");
      await load();
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Could not update this user.";
      setError(msg);
      toast.error("Update failed", { description: msg });
    } finally {
      setBusy(false);
    }
  };

  const chips: { value: Filter; label: string }[] = [
    { value: "all", label: "All users" },
    { value: "active", label: "Active" },
    { value: "blocked", label: "Blocked" },
  ];

  const statusBadge = (u: Profile) =>
    u.isBlocked ? (
      <span className="inline-flex whitespace-nowrap rounded-full bg-red-50 px-2.5 py-1 text-xs font-bold text-red-700 ring-1 ring-inset ring-red-200">
        Blocked
      </span>
    ) : (
      <span className="inline-flex whitespace-nowrap rounded-full bg-green-50 px-2.5 py-1 text-xs font-bold text-green-800 ring-1 ring-inset ring-green-200">
        Active
      </span>
    );

  const actionBtn = (u: Profile) => {
    const isAdminAccount = isAdminEmail(u.email);
    if (isAdminAccount)
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-light px-2.5 py-1 text-xs font-bold text-brand">
          <ShieldCheck size={13} aria-hidden /> Admin
        </span>
      );
    return u.isBlocked ? (
      <IconTip label="Unblock user">
        <button
          onClick={() => { setTarget(u); setReason(""); }}
          aria-label={`Unblock ${u.name || u.email}`}
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-black/15 bg-white text-ink/70 shadow-sm transition hover:border-brand/40 hover:text-brand focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand/20"
        >
          <UserCheck size={15} aria-hidden />
        </button>
      </IconTip>
    ) : (
      <IconTip label="Block user">
        <button
          onClick={() => { setTarget(u); setReason(""); }}
          aria-label={`Block ${u.name || u.email}`}
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-red-50 text-accent shadow-sm transition hover:bg-accent hover:text-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent/25"
        >
          <Ban size={15} aria-hidden />
        </button>
      </IconTip>
    );
  };

  const identity = (u: Profile) => (
    <span className="flex min-w-0 items-center gap-3.5">
      <span aria-hidden className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full font-display text-sm font-extrabold text-white ${u.isBlocked ? "bg-ink/35" : "bg-brand"}`}>
        {(u.name || u.email || "U").trim().charAt(0).toUpperCase()}
      </span>
      <span className="min-w-0">
        <span className="block truncate font-semibold" title={u.name || undefined}>{u.name || "—"}</span>
        <span className="flex items-center gap-1 truncate text-xs text-ink/50" title={u.email}>
          <Mail size={12} aria-hidden /> {u.email}
        </span>
        {u.isBlocked && u.blockedReason && (
          <span className="block truncate text-xs font-medium text-accent">Reason: {u.blockedReason}</span>
        )}
      </span>
    </span>
  );

  return (
    <>
      <PageHeader
        title="Users"
        subtitle="Everyone who created an account. Block a misbehaving user — they will not be able to place orders or post reviews until unblocked."
      />
      {error && <ErrorBanner message={error} />}
      {!available && !loading && (
        <p role="alert" className="mt-5 rounded-2xl border border-amber-300 bg-amber-50 px-5 py-4 text-sm font-medium text-amber-900">
          User management table is not set up yet — run the latest <code className="font-semibold">supabase/schema.sql</code> in
          Supabase SQL Editor, then reload this page. Existing accounts will appear automatically.
        </p>
      )}

      {/* Stats */}
      <div className="mt-6 grid grid-cols-3 gap-3 sm:gap-4">
        {[
          { label: "Total users", value: total },
          { label: "Blocked (this page)", value: blockedCount },
          { label: "New this month (this page)", value: newThisMonth },
        ].map(({ label, value }) => (
          <Card key={label} className="p-4 sm:p-5">
            <p className="font-display text-[22px] font-black leading-none tracking-tight sm:text-[28px]">
              {loading ? "—" : value}
            </p>
            <p className="mt-1.5 text-sm font-semibold text-ink/70">{label}</p>
          </Card>
        ))}
      </div>

      <Card className="mt-6 overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-black/[0.06] px-5 py-4 lg:flex-row lg:items-center">
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filter users">
            {chips.map(({ value, label }) => (
              <button
                key={value}
                onClick={() => { setFilter(value); setPage(1); }}
                aria-pressed={filter === value}
                className={`rounded-full px-3.5 py-2 text-sm font-bold shadow-sm transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand/20 ${
                  filter === value
                    ? "bg-brand text-white"
                    : "border border-black/10 bg-white text-ink/65 hover:border-brand/40 hover:text-brand"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="relative flex-1 lg:max-w-sm lg:ml-auto">
            <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink/35" aria-hidden />
            <input
              value={query}
              onChange={(e) => { setQuery(e.target.value); setPage(1); }}
              type="search"
              placeholder="Search name, email or phone…"
              aria-label="Search users"
              className={`${inputCls} pl-10`}
            />
          </div>
        </div>

        {loading ? (
          <SkeletonRows />
        ) : users.length === 0 ? (
          <EmptyState
            icon={query || filter !== "all" ? <SearchX size={28} aria-hidden /> : <Users size={28} aria-hidden />}
            title={query || filter !== "all" ? "No users match" : "No users yet"}
            text={
              query || filter !== "all"
                ? "Try a different search or filter."
                : "When a customer signs up with Google or email, their account will appear here."
            }
          />
        ) : (
          <>
            <div className="scrollbar-theme hidden overflow-x-auto md:block">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead className="border-b border-black/[0.06] bg-sand/70 text-[11px] uppercase tracking-wider text-ink/45">
                  <tr>
                    <th scope="col" className="px-5 py-3 font-bold">User</th>
                    <th scope="col" className="px-5 py-3 font-bold">Phone</th>
                    <th scope="col" className="px-5 py-3 font-bold">Joined</th>
                    <th scope="col" className="px-5 py-3 text-right font-bold">Orders</th>
                    <th scope="col" className="px-5 py-3 font-bold">Status</th>
                    <th scope="col" className="px-5 py-3 text-right font-bold">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u.id} className="border-b border-black/[0.04] transition last:border-0 hover:bg-sand/50">
                      <td className="px-5 py-3">{identity(u)}</td>
                      <td className="whitespace-nowrap px-5 py-3 text-ink/70">
                        {u.phone ? (
                          <a href={`tel:${u.phone}`} className="inline-flex items-center gap-1.5 font-medium text-brand hover:underline">
                            <Phone size={13} aria-hidden /> {u.phone}
                          </a>
                        ) : "—"}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3 text-ink/60">
                        <span className="inline-flex items-center gap-1.5">
                          <CalendarDays size={13} aria-hidden /> {joined(u.createdAt)}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-right font-bold">{u.ordersCount ?? 0}</td>
                      <td className="px-5 py-3">{statusBadge(u)}</td>
                      <td className="px-5 py-3"><span className="flex justify-end">{actionBtn(u)}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <ul className="divide-y divide-black/[0.05] md:hidden">
              {users.map((u) => (
                <li key={u.id} className="px-5 py-4">
                  <div className="flex items-start justify-between gap-3">
                    {identity(u)}
                    {statusBadge(u)}
                  </div>
                  <p className="mt-2 text-xs text-ink/50">
                    Joined {joined(u.createdAt)} · {u.ordersCount ?? 0} orders{u.phone ? ` · ${u.phone}` : ""}
                  </p>
                  <div className="mt-3 flex justify-end">{actionBtn(u)}</div>
                </li>
              ))}
            </ul>
          </>
        )}

        <Pagination
          page={page}
          pageSize={pageSize}
          total={total}
          label="users"
          onPageChange={setPage}
          onPageSizeChange={(n) => { setPageSize(n); setPage(1); }}
        />
      </Card>

      <AlertDialog open={target !== null} onOpenChange={(open) => { if (!open && !busy) setTarget(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {target?.isBlocked ? "Unblock this user?" : "Block this user?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {target?.isBlocked ? (
                <>{target.email} will be able to place orders and post reviews again.</>
              ) : (
                <>{target?.email} will not be able to place orders or post reviews while blocked. They can still browse and log in.</>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          {target && !target.isBlocked && (
            <label className="block text-sm font-semibold text-ink/85">
              Reason (optional, shown only in admin)
              <input
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="e.g. Fake orders / abusive reviews"
                className={`${inputCls} mt-1.5 font-normal`}
              />
            </label>
          )}
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}>Cancel</AlertDialogCancel>
            <AlertDialogAction disabled={busy} onClick={(e) => { e.preventDefault(); confirmToggle(); }}>
              {busy ? (
                <><Loader2 size={16} className="animate-spin" aria-hidden /> Saving…</>
              ) : target?.isBlocked ? "Unblock user" : "Block user"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
