import type { Metadata } from "next";
import Link from "next/link";
import { ShieldAlert, ShoppingBag } from "../../components/icons";

export const metadata: Metadata = {
  title: "Unauthorized | JR Sportswear",
  description: "This page is for store admins only.",
  robots: { index: false, follow: false },
};

export default function UnauthorizedPage() {
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <p className="flex justify-center text-accent">
        <ShieldAlert size={56} aria-hidden />
      </p>
      <h1 className="mt-4 font-display text-3xl font-extrabold tracking-tight">Unauthorized</h1>
      <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-ink/60">
        Unauthorized — this page is for store admins only. Your account does not
        have permission to open it.
      </p>
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        <Link
          href="/"
          className="flex items-center gap-2 rounded-xl bg-brand px-5 py-3 font-bold text-white transition hover:bg-brand-dark"
        >
          <ShoppingBag size={17} aria-hidden /> Back Home
        </Link>
        <Link
          href="/account"
          className="rounded-xl border border-black/20 bg-white px-5 py-3 font-semibold"
        >
          My Account
        </Link>
      </div>
    </div>
  );
}
