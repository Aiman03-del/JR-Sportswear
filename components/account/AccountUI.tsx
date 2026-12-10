"use client";
import type { ReactNode } from "react";
import { statusLabel, type OrderStatus } from "@/lib/types";

/** Shared premium building blocks for the customer account area. */

export function SectionHeader({
  eyebrow,
  title,
  note,
  action,
}: {
  eyebrow?: string;
  title: string;
  note?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        {eyebrow && (
          <p className="flex items-center gap-2 text-[11px] font-black uppercase tracking-[0.22em] text-accent">
            <span className="h-[3px] w-7 -skew-x-[24deg] bg-gradient-to-r from-cyan via-accent to-gold" aria-hidden />
            {eyebrow}
          </p>
        )}
        <h2 className="sport-heading mt-1.5 text-2xl text-ink sm:text-[28px]">{title}</h2>
        {note && <p className="mt-1 text-sm text-ink/55">{note}</p>}
      </div>
      {action}
    </div>
  );
}

const STATUS_STYLES: Record<OrderStatus, string> = {
  pending: "bg-yellow-light text-yellow-dark ring-yellow/50",
  confirmed: "bg-cyan-light text-cyan-dark ring-cyan/40",
  shipped: "bg-pink-light text-accent ring-pink/50",
  delivered: "bg-emerald-50 text-emerald-700 ring-emerald-300",
  cancelled: "bg-red-50 text-red-600 ring-red-200",
};

const STATUS_DOT: Record<OrderStatus, string> = {
  pending: "bg-yellow",
  confirmed: "bg-cyan",
  shipped: "bg-accent",
  delivered: "bg-emerald-500",
  cancelled: "bg-red-500",
};

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-black uppercase tracking-wider ring-1 ${STATUS_STYLES[status]}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${STATUS_DOT[status]}`} aria-hidden />
      {statusLabel(status)}
    </span>
  );
}

const STEPS: OrderStatus[] = ["pending", "confirmed", "shipped", "delivered"];

/** Slim delivery progress track. Cancelled orders show no track. */
export function OrderProgress({ status }: { status: OrderStatus }) {
  if (status === "cancelled") return null;
  const current = STEPS.indexOf(status);
  return (
    <ol className="mt-4 flex items-start" aria-label={`Order status: ${statusLabel(status)}`}>
      {STEPS.map((step, i) => (
        <li key={step} className="relative flex flex-1 flex-col items-center">
          {i > 0 && (
            <span
              aria-hidden
              className={`absolute right-1/2 top-[5px] h-[3px] w-full -translate-y-1/2 rounded-full ${
                i <= current ? "bg-gradient-to-r from-cyan to-accent" : "bg-black/[0.08]"
              }`}
            />
          )}
          <span
            aria-hidden
            className={`relative z-10 h-[11px] w-[11px] rounded-full ring-4 ring-white ${
              i <= current ? (i === current ? "bg-accent" : "bg-cyan") : "bg-black/15"
            }`}
          />
          <span
            className={`mt-1.5 text-[10px] font-bold uppercase tracking-wide sm:text-[11px] ${
              i <= current ? "text-ink" : "text-ink/35"
            }`}
          >
            {statusLabel(step)}
          </span>
        </li>
      ))}
    </ol>
  );
}

export function Skeleton({ className = "" }: { className?: string }) {
  return <div aria-hidden className={`animate-pulse rounded-xl bg-black/[0.07] ${className}`} />;
}

export function AccountSkeleton() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:py-12" role="status" aria-label="Loading your account">
      <div className="overflow-hidden rounded-[28px] bg-brand p-6 sm:p-8">
        <div className="flex items-center gap-4 sm:gap-5">
          <Skeleton className="h-16 w-16 !rounded-full bg-white/15 sm:h-20 sm:w-20" />
          <div className="flex-1 space-y-2.5">
            <Skeleton className="h-6 w-44 max-w-full bg-white/15" />
            <Skeleton className="h-4 w-60 max-w-full bg-white/10" />
            <Skeleton className="h-5 w-32 bg-white/10" />
          </div>
        </div>
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-[240px_1fr]">
        <Skeleton className="hidden h-56 lg:block" />
        <div className="grid gap-4 sm:grid-cols-2">
          <Skeleton className="h-36" />
          <Skeleton className="h-36" />
          <Skeleton className="h-36" />
          <Skeleton className="h-36" />
        </div>
      </div>
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  note,
  children,
}: {
  icon: ReactNode;
  title: string;
  note: string;
  children?: ReactNode;
}) {
  return (
    <div className="relative overflow-hidden rounded-[24px] border border-black/[0.06] bg-white px-5 py-12 text-center shadow-card sm:py-14">
      <div className="speed-lines pointer-events-none absolute inset-x-0 top-0 h-20 opacity-60" aria-hidden />
      <div className="relative">
        <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-brand text-cyan shadow-lift">
          {icon}
        </span>
        <p className="sport-heading mt-5 text-xl text-ink">{title}</p>
        <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-ink/55">{note}</p>
        {children && <div className="mt-6 flex flex-wrap justify-center gap-3">{children}</div>}
      </div>
    </div>
  );
}
