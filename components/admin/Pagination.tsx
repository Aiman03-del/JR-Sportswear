"use client";
import { ChevronLeft, ChevronRight } from "../icons";

/** Admin list pagination: total count, page-size selector (10/20/50),
 *  prev/next and numbered pages (with ellipsis). Mobile: prev/next +
 *  "Page x of y" stay usable, numbers shrink. */
export default function Pagination({
  page,
  pageSize,
  total,
  onPageChange,
  onPageSizeChange,
  label = "items",
}: {
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
  label?: string;
}) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const current = Math.min(Math.max(1, page), totalPages);
  const from = total === 0 ? 0 : (current - 1) * pageSize + 1;
  const to = Math.min(total, current * pageSize);

  // Page numbers with ellipsis: 1 … 4 5 6 … 20
  const numbers: (number | "…")[] = [];
  for (let p = 1; p <= totalPages; p++) {
    if (p === 1 || p === totalPages || Math.abs(p - current) <= 1) numbers.push(p);
    else if (numbers[numbers.length - 1] !== "…") numbers.push("…");
  }

  const btn =
    "inline-flex h-9 min-w-9 items-center justify-center rounded-lg border border-black/10 bg-white px-2 text-sm font-bold text-ink/70 shadow-sm transition hover:border-brand/40 hover:text-brand focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand/20 disabled:cursor-not-allowed disabled:opacity-40";

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-3 border-t border-black/[0.06] px-5 py-4">
      <p className="text-sm text-ink/55" aria-live="polite">
        Showing <b className="text-ink">{from}–{to}</b> of <b className="text-ink">{total}</b> {label}
      </p>

      <label className="flex items-center gap-2 text-sm text-ink/55">
        Per page
        <select
          value={pageSize}
          onChange={(e) => onPageSizeChange(Number(e.target.value))}
          aria-label={`${label} per page`}
          className="rounded-lg border border-black/15 bg-white px-2 py-1.5 text-sm font-bold text-ink shadow-sm outline-none transition focus:border-brand focus:ring-4 focus:ring-brand/10"
        >
          {[10, 20, 50].map((n) => (
            <option key={n} value={n}>{n}</option>
          ))}
        </select>
      </label>

      <nav aria-label="Pagination" className="ml-auto flex items-center gap-1.5">
        <button
          className={btn}
          disabled={current <= 1}
          onClick={() => onPageChange(current - 1)}
          aria-label="Previous page"
        >
          <ChevronLeft size={16} aria-hidden />
          <span className="hidden sm:inline">Prev</span>
        </button>
        <span className="px-1 text-sm font-semibold text-ink/55 sm:hidden">
          {current} / {totalPages}
        </span>
        <span className="hidden items-center gap-1.5 sm:flex">
          {numbers.map((n, i) =>
            n === "…" ? (
              <span key={`e${i}`} className="px-1 text-ink/35" aria-hidden>…</span>
            ) : (
              <button
                key={n}
                onClick={() => onPageChange(n)}
                aria-current={n === current ? "page" : undefined}
                aria-label={`Page ${n}`}
                className={`${btn} ${n === current ? "border-brand bg-brand text-white hover:text-white" : ""}`}
              >
                {n}
              </button>
            )
          )}
        </span>
        <button
          className={btn}
          disabled={current >= totalPages}
          onClick={() => onPageChange(current + 1)}
          aria-label="Next page"
        >
          <span className="hidden sm:inline">Next</span>
          <ChevronRight size={16} aria-hidden />
        </button>
      </nav>
    </div>
  );
}
