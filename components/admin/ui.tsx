"use client";
import type { ReactNode } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";

/** Shared admin UI primitives — one look for every admin page. */

export const inputCls =
  "w-full rounded-xl border border-black/15 bg-white px-3.5 py-2.5 text-sm text-ink shadow-sm outline-none transition placeholder:text-ink/35 focus:border-brand focus:ring-4 focus:ring-brand/10";

export const btnPrimary =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-accent-dark focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent/30 disabled:opacity-60";

export const btnBrand =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-brand-dark focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand/30 disabled:opacity-60";

export const btnGhost =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-black/15 bg-white px-4 py-2.5 text-sm font-semibold text-ink/80 shadow-sm transition hover:border-brand/40 hover:text-brand focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand/20";

export const iconBtn =
  "inline-flex h-9 w-9 items-center justify-center rounded-lg transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand/20";

export function PageHeader({
  title,
  subtitle,
  action,
}: {
  title: ReactNode;
  subtitle?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <h1 className="font-display text-[26px] font-extrabold leading-tight tracking-tight text-ink">
          {title}
        </h1>
        {subtitle && <p className="mt-1 max-w-2xl text-sm leading-relaxed text-ink/55">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function Card({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`rounded-2xl border border-black/[0.07] bg-white shadow-card ${className}`}
    >
      {children}
    </section>
  );
}

export function CardHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-black/[0.06] px-5 py-4">
      <div>
        <h2 className="font-display text-base font-extrabold tracking-tight">{title}</h2>
        {subtitle && <p className="mt-0.5 text-xs text-ink/50">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  text,
  actionHref,
  actionLabel,
}: {
  icon: ReactNode;
  title: string;
  text: string;
  actionHref?: string;
  actionLabel?: string;
}) {
  return (
    <div className="px-5 py-14 text-center">
      <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-light text-brand">
        {icon}
      </span>
      <p className="mt-4 font-display text-lg font-extrabold tracking-tight">{title}</p>
      <p className="mx-auto mt-1.5 max-w-sm text-sm leading-relaxed text-ink/55">{text}</p>
      {actionHref && actionLabel && (
        <Link href={actionHref} className={`${btnPrimary} mt-5`}>
          {actionLabel}
        </Link>
      )}
    </div>
  );
}

export function ErrorBanner({ message }: { message: string }) {
  return (
    <p role="alert" className="mt-5 rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm font-medium text-accent">
      {message}
    </p>
  );
}

/** Pulsing placeholder rows while Supabase data loads. */
export function SkeletonRows({ rows = 4 }: { rows?: number }) {
  const reduce = useReducedMotion();
  return (
    <div className="space-y-3 px-5 py-5" aria-label="Loading" aria-busy="true">
      {Array.from({ length: rows }).map((_, i) => (
        <motion.div
          key={i}
          className="h-12 rounded-xl bg-sand"
          animate={reduce ? undefined : { opacity: [0.55, 1, 0.55] }}
          transition={{ duration: 1.4, repeat: Infinity, delay: i * 0.12 }}
        />
      ))}
    </div>
  );
}

export function Field({
  label,
  hint,
  children,
  className = "",
}: {
  label: string;
  hint?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={`block text-sm font-semibold text-ink/85 ${className}`}>
      {label}
      <span className="mt-1.5 block font-normal">{children}</span>
      {hint && <span className="mt-1.5 block text-xs font-normal leading-relaxed text-ink/50">{hint}</span>}
    </label>
  );
}
