"use client";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { Download, Mail, Search, Trash2 } from "../../../components/icons";
import {
  deleteSubscriber, exportSubscribersCsv, getSubscribers, type Subscriber,
} from "@/lib/api";
import Pagination from "@/components/admin/Pagination";
import { useAuth } from "@/lib/auth";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Card, EmptyState, ErrorBanner, inputCls, PageHeader, SkeletonRows } from "@/components/admin/ui";
import { IconTip } from "@/components/ui/tooltip";

export default function AdminSubscribersPage() {
  const { isAdmin } = useAuth();
  const [rows, setRows] = useState<Subscriber[]>([]);
  const [total, setTotal] = useState(0);
  const [available, setAvailable] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [target, setTarget] = useState<Subscriber | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await getSubscribers({ page, pageSize, search: query });
      setRows(r.rows); setTotal(r.total); setAvailable(r.available); setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load subscribers.");
    } finally { setLoading(false); }
  }, [page, pageSize, query]);

  useEffect(() => {
    const t = setTimeout(load, query ? 350 : 0);
    return () => clearTimeout(t);
  }, [load, query]);

  async function exportCsv() {
    try {
      const csv = await exportSubscribersCsv();
      const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
      const a = document.createElement("a");
      a.href = url; a.download = "jr-sportswear-subscribers.csv"; a.click();
      URL.revokeObjectURL(url);
      toast.success("CSV downloaded");
    } catch { toast.error("Export failed"); }
  }

  return (
    <>
      <PageHeader title="Newsletter Subscribers"
        subtitle="People who subscribed from the footer — their email list is collected here." />
      {error && <div className="mt-5"><ErrorBanner message={error} /></div>}
      {!available && !loading && (
        <div className="mt-5"><ErrorBanner message="The newsletter_subscribers table has not been created yet — run the new section of schema.sql in Supabase." /></div>
      )}
      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
        <label className="relative flex-1">
          <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink/35" />
          <input className={`${inputCls} pl-10`} value={query} placeholder="Search email…"
            onChange={(e) => { setQuery(e.target.value); setPage(1); }} aria-label="Search subscribers" />
        </label>
        <IconTip label="Export CSV" side="bottom">
          <button
            onClick={exportCsv}
            aria-label="Export subscribers as CSV"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center self-end rounded-xl border border-black/15 bg-white text-ink/80 shadow-sm transition hover:border-brand/40 hover:text-brand focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand/20 sm:self-auto"
          >
            <Download size={16} aria-hidden />
          </button>
        </IconTip>
      </div>

      <Card className="mt-5 overflow-hidden">
        {loading ? <SkeletonRows /> : rows.length === 0 ? (
          <EmptyState icon={<Mail size={26} />} title="No subscribers yet"
            text="When someone subscribes to the footer newsletter, their email will appear here." />
        ) : (
          <ul className="divide-y divide-black/[0.06]">
            {rows.map((r) => (
              <li key={r.id} className="flex items-center gap-3 px-5 py-3.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-cyan-light text-cyan-dark">
                  <Mail size={18} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold" title={r.email}>{r.email}</p>
                  <p className="text-xs text-ink/50">
                    {new Date(r.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                  </p>
                </div>
                {isAdmin && (
                  <IconTip label="Delete subscriber">
                    <button onClick={() => setTarget(r)} aria-label={`Delete ${r.email}`}
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-ink/40 transition hover:bg-pink-light hover:text-accent focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent/25">
                      <Trash2 size={17} aria-hidden />
                    </button>
                  </IconTip>
                )}
              </li>
            ))}
          </ul>
        )}
        <Pagination page={page} pageSize={pageSize} total={total} label="subscribers"
          onPageChange={setPage}
          onPageSizeChange={(s) => { setPageSize(s); setPage(1); }} />
      </Card>

      <AlertDialog open={!!target} onOpenChange={(o) => !o && setTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this subscriber?</AlertDialogTitle>
            <AlertDialogDescription>{target?.email} will be removed from the list.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={async () => {
                if (!target) return;
                try {
                  await deleteSubscriber(target.id);
                  toast.success("Subscriber removed");
                  setTarget(null);
                  load();
                } catch { toast.error("Delete failed"); }
              }}>
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
