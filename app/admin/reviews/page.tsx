"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  Ban, Check, Loader2, MessageSquare, Search, SearchX, Trash2, X,
} from "../../../components/icons";
import type { ProductReview, ReviewStatus } from "@/lib/types";
import { deleteReview, getReviewsAdmin, moderateReview, setUserBlocked } from "@/lib/api";
import Pagination from "@/components/admin/Pagination";
import Stars from "@/components/Stars";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Card, EmptyState, ErrorBanner, inputCls, PageHeader, SkeletonRows,
} from "@/components/admin/ui";
import { IconTip } from "@/components/ui/tooltip";

type Filter = "all" | ReviewStatus;

const statusBadge = (s: ReviewStatus) =>
  s === "approved" ? (
    <span className="inline-flex whitespace-nowrap rounded-full bg-green-50 px-2.5 py-1 text-xs font-bold text-green-800 ring-1 ring-inset ring-green-200">Approved</span>
  ) : s === "rejected" ? (
    <span className="inline-flex whitespace-nowrap rounded-full bg-red-50 px-2.5 py-1 text-xs font-bold text-red-700 ring-1 ring-inset ring-red-200">Rejected</span>
  ) : (
    <span className="inline-flex whitespace-nowrap rounded-full bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-800 ring-1 ring-inset ring-amber-200">Pending</span>
  );

export default function AdminReviewsPage() {
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [total, setTotal] = useState(0);
  const [available, setAvailable] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("pending");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [busyId, setBusyId] = useState("");
  const [toDelete, setToDelete] = useState<ProductReview | null>(null);
  const [toBlock, setToBlock] = useState<ProductReview | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getReviewsAdmin({ page, pageSize, search: query, status: filter });
      setReviews(res.rows);
      setTotal(res.total);
      setAvailable(res.available);
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load reviews.");
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, query, filter]);

  useEffect(() => {
    const t = setTimeout(load, query ? 350 : 0);
    return () => clearTimeout(t);
  }, [load, query]);

  const moderate = async (review: ProductReview, status: ReviewStatus) => {
    setBusyId(review.id);
    try {
      await moderateReview(review.id, status);
      toast.success(status === "approved" ? "Review approved" : "Review rejected", {
        description:
          status === "approved"
            ? "It is now visible on the product page."
            : "It will not be shown on the storefront.",
      });
      await load();
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Could not update this review.";
      setError(msg);
      toast.error("Update failed", { description: msg });
    } finally {
      setBusyId("");
    }
  };

  const remove = async () => {
    if (!toDelete) return;
    setBusyId(toDelete.id);
    try {
      await deleteReview(toDelete.id);
      toast.success("Review deleted");
      setToDelete(null);
      await load();
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Could not delete this review.";
      setError(msg);
      toast.error("Delete failed", { description: msg });
    } finally {
      setBusyId("");
    }
  };

  const blockReviewer = async () => {
    if (!toBlock) return;
    setBusyId(toBlock.id);
    try {
      await setUserBlocked(toBlock.userId, true, "Blocked from review moderation");
      toast.success("Reviewer blocked", {
        description: `${toBlock.customerName} can no longer order or post reviews.`,
      });
      setToBlock(null);
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Could not block this user.";
      setError(msg);
      toast.error("Block failed", { description: msg });
    } finally {
      setBusyId("");
    }
  };

  const chips: { value: Filter; label: string }[] = [
    { value: "pending", label: "Pending" },
    { value: "approved", label: "Approved" },
    { value: "rejected", label: "Rejected" },
    { value: "all", label: "All" },
  ];

  return (
    <>
      <PageHeader
        title="Reviews"
        subtitle="Customer reviews wait here for your approval — only approved reviews appear on product pages."
      />
      {error && <ErrorBanner message={error} />}
      {!available && !loading && (
        <p role="alert" className="mt-5 rounded-2xl border border-amber-300 bg-amber-50 px-5 py-4 text-sm font-medium text-amber-900">
          Reviews table is not set up yet — run the latest <code className="font-semibold">supabase/schema.sql</code> in
          Supabase SQL Editor, then reload this page.
        </p>
      )}

      <Card className="mt-6 overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-black/[0.06] px-5 py-4 lg:flex-row lg:items-center">
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filter reviews">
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
          <div className="relative flex-1 lg:ml-auto lg:max-w-sm">
            <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink/35" aria-hidden />
            <input
              value={query}
              onChange={(e) => { setQuery(e.target.value); setPage(1); }}
              type="search"
              placeholder="Search customer or comment…"
              aria-label="Search reviews"
              className={`${inputCls} pl-10`}
            />
          </div>
        </div>

        {loading ? (
          <SkeletonRows />
        ) : reviews.length === 0 ? (
          <EmptyState
            icon={query ? <SearchX size={28} aria-hidden /> : <MessageSquare size={28} aria-hidden />}
            title={query ? "No reviews match" : filter === "pending" ? "No pending reviews" : "No reviews here"}
            text={
              query
                ? "Try a different search term."
                : "When a logged-in customer reviews a jersey, it will wait here for your approval."
            }
          />
        ) : (
          <ul className="divide-y divide-black/[0.05]">
            {reviews.map((r) => (
              <li key={r.id} className="px-5 py-4">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                  <span aria-hidden className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand font-display text-sm font-extrabold text-white">
                    {(r.customerName || "C").trim().charAt(0).toUpperCase()}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate font-semibold">{r.customerName}</span>
                    <span className="block text-xs text-ink/50">
                      {new Date(r.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                      {r.productName && (
                        <>
                          {" · "}
                          {r.productSlug ? (
                            <Link href={`/product/${r.productSlug}`} className="font-semibold text-brand hover:underline">
                              {r.productName}
                            </Link>
                          ) : r.productName}
                        </>
                      )}
                    </span>
                  </span>
                  <span className="ml-auto flex items-center gap-2.5">
                    <Stars rating={r.rating} />
                    {statusBadge(r.status)}
                  </span>
                </div>
                {r.comment && <p className="mt-2.5 leading-relaxed text-ink/80">{r.comment}</p>}
                <div className="mt-3 flex flex-nowrap justify-end gap-1.5">
                  {r.status !== "approved" && (
                    <IconTip label="Approve review">
                      <button
                        onClick={() => moderate(r, "approved")}
                        disabled={busyId === r.id}
                        aria-label={`Approve review by ${r.customerName}`}
                        className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand text-white shadow-sm transition hover:bg-brand-dark focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand/25 disabled:opacity-50"
                      >
                        {busyId === r.id ? <Loader2 size={15} className="animate-spin" aria-hidden /> : <Check size={15} aria-hidden />}
                      </button>
                    </IconTip>
                  )}
                  {r.status !== "rejected" && (
                    <IconTip label="Reject review">
                      <button
                        onClick={() => moderate(r, "rejected")}
                        disabled={busyId === r.id}
                        aria-label={`Reject review by ${r.customerName}`}
                        className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-black/15 bg-white text-ink/70 shadow-sm transition hover:border-brand/40 hover:text-brand focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand/20 disabled:opacity-50"
                      >
                        <X size={15} aria-hidden />
                      </button>
                    </IconTip>
                  )}
                  <IconTip label="Block reviewer">
                    <button
                      onClick={() => setToBlock(r)}
                      disabled={busyId === r.id}
                      aria-label={`Block reviewer ${r.customerName}`}
                      className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-black/15 bg-white text-ink/70 shadow-sm transition hover:border-brand/40 hover:text-brand focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand/20 disabled:opacity-50"
                    >
                      <Ban size={15} aria-hidden />
                    </button>
                  </IconTip>
                  <IconTip label="Delete review">
                    <button
                      onClick={() => setToDelete(r)}
                      disabled={busyId === r.id}
                      aria-label={`Delete review by ${r.customerName}`}
                      className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-red-50 text-accent shadow-sm transition hover:bg-accent hover:text-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent/25 disabled:opacity-50"
                    >
                      <Trash2 size={15} aria-hidden />
                    </button>
                  </IconTip>
                </div>
              </li>
            ))}
          </ul>
        )}

        <Pagination
          page={page}
          pageSize={pageSize}
          total={total}
          label="reviews"
          onPageChange={setPage}
          onPageSizeChange={(n) => { setPageSize(n); setPage(1); }}
        />
      </Card>

      <AlertDialog open={toDelete !== null} onOpenChange={(open) => { if (!open) setToDelete(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this review?</AlertDialogTitle>
            <AlertDialogDescription>
              {toDelete ? <>The review by {toDelete.customerName} will be permanently removed.</> : null}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={(e) => { e.preventDefault(); remove(); }}>
              Delete review
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={toBlock !== null} onOpenChange={(open) => { if (!open) setToBlock(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Block this reviewer?</AlertDialogTitle>
            <AlertDialogDescription>
              {toBlock ? (
                <>{toBlock.customerName} will not be able to place orders or post reviews while blocked. You can unblock them anytime from Users.</>
              ) : null}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={(e) => { e.preventDefault(); blockReviewer(); }}>
              Block user
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
