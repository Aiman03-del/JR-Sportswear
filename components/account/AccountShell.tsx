"use client";
import { toast } from "sonner";
import { Suspense, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  Briefcase,
  CrownIcon,
  Heart,
  LayoutDashboard,
  LogOut,
  Mail,
  PackageSearch,
  Settings,
  ShoppingBag,
  User,
} from "../icons";
import { IconTip } from "@/components/ui/tooltip";
import { useAuth, userAvatarUrl, userDisplayName } from "@/lib/auth";
import { AccountSkeleton } from "./AccountUI";

// Private area: middleware.ts redirects logged-out visitors to /login
// before this renders (when Supabase is configured). This client guard is
// the second layer and also covers the not-configured case.
function AccountShell({ children }: { children: ReactNode }) {
  const { user, loading, isAdmin, isStaff, signOut } = useAuth();
  const pathname = usePathname();
  const params = useSearchParams();
  const router = useRouter();

  if (loading) return <AccountSkeleton />;

  if (!user)
    return (
      <div className="mx-auto max-w-6xl px-4 py-10 sm:py-16">
        <div className="relative mx-auto max-w-lg overflow-hidden rounded-[28px] bg-brand px-6 py-12 text-center shadow-lift sm:px-10">
          <div className="speed-lines pointer-events-none absolute inset-0" aria-hidden />
          <div
            className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-accent/30 blur-3xl"
            aria-hidden
          />
          <div
            className="pointer-events-none absolute -bottom-20 -left-16 h-48 w-48 rounded-full bg-cyan/25 blur-3xl"
            aria-hidden
          />
          <div className="relative">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.png" alt="" className="mx-auto h-20 w-20 object-contain" />
            <h1 className="sport-heading mt-5 text-3xl text-white">You are not logged in</h1>
            <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-white/70">
              Log in with Google or email to see your orders here. You can still shop and
              check out as a guest without an account.
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <Link
                href={`/login?next=${encodeURIComponent(pathname)}`}
                className="slash bg-accent py-3 pl-6 pr-8 text-sm font-black uppercase tracking-wide text-white transition hover:bg-accent-dark"
              >
                Log In
              </Link>
              <Link
                href={`/signup?next=${encodeURIComponent(pathname)}`}
                className="rounded-full border border-white/30 px-6 py-3 text-sm font-bold text-white transition hover:border-cyan hover:text-cyan"
              >
                Create Account
              </Link>
            </div>
          </div>
        </div>
      </div>
    );

  const avatar = userAvatarUrl(user);
  const name = userDisplayName(user);
  const provider = user.app_metadata?.provider === "google" ? "Google" : "Email";
  const notAuthorized = params.get("error") === "not-authorized";
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

  const links = [
    { label: "Overview", href: "/account", icon: User },
    { label: "My Orders", href: "/account/orders", icon: PackageSearch },
    { label: "Wishlist", href: "/wishlist", icon: Heart },
    { label: "Settings", href: "/account/settings", icon: Settings },
  ];

  const onSignOut = async () => {
    await signOut();
    toast.success("Logged out", { description: "See you soon!" });
    router.push("/");
    router.refresh();
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:py-12">
      {notAuthorized && !isAdmin && !isStaff && (
        <p
          role="alert"
          className="mb-6 flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm font-medium text-red-700"
        >
          <AlertTriangle size={18} className="mt-0.5 shrink-0" aria-hidden />
          <span>
            That page is for the store team only. You are signed in as {user.email}.
          </span>
        </p>
      )}

      {/* Profile hero */}
      <section className="relative overflow-hidden rounded-[28px] bg-brand shadow-lift">
        <div className="speed-lines pointer-events-none absolute inset-0" aria-hidden />
        <div className="halftone pointer-events-none absolute inset-y-0 right-0 w-1/2 opacity-40" aria-hidden />
        <div
          className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-accent/30 blur-3xl"
          aria-hidden
        />
        <div
          className="pointer-events-none absolute -bottom-28 left-1/3 h-56 w-56 rounded-full bg-cyan/20 blur-3xl"
          aria-hidden
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/logo.png"
          alt=""
          aria-hidden
          className="pointer-events-none absolute -right-4 top-1/2 hidden h-44 w-44 -translate-y-1/2 object-contain opacity-90 md:block lg:right-10 lg:h-52 lg:w-52"
        />
        <div className="absolute inset-x-0 bottom-0 h-1 bg-gradient-to-r from-cyan via-accent to-gold" aria-hidden />

        <div className="relative flex flex-col gap-5 p-6 sm:p-8 md:pr-56 lg:pr-72">
          <div className="flex min-w-0 items-center gap-4 sm:gap-5">
            <span className="relative shrink-0">
              <span
                className="absolute -inset-1 rounded-full bg-gradient-to-tr from-cyan via-accent to-gold"
                aria-hidden
              />
              {avatar ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={avatar}
                  alt=""
                  className="relative h-16 w-16 rounded-full object-cover ring-4 ring-brand sm:h-20 sm:w-20"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <span className="relative flex h-16 w-16 items-center justify-center rounded-full bg-brand-dark font-display text-xl font-black uppercase italic text-white ring-4 ring-brand sm:h-20 sm:w-20 sm:text-2xl">
                  {initials || "JR"}
                </span>
              )}
              {(isAdmin || isStaff) && (
                <IconTip label={isAdmin ? "Admin" : "Staff"}>
                <span
                  tabIndex={0}
                  role="img"
                  aria-label={isAdmin ? "Admin" : "Staff"}
                  className={`absolute -bottom-1 -right-1 z-10 flex h-6 w-6 items-center justify-center rounded-full ring-[3px] ring-brand ${
                    isAdmin ? "bg-gold text-brand" : "bg-cyan text-brand"
                  }`}
                >
                  {isAdmin ? <CrownIcon size={11} aria-hidden /> : <Briefcase size={11} aria-hidden />}
                </span>
                </IconTip>
              )}
            </span>

            <div className="min-w-0">
              <p className="text-[11px] font-black uppercase tracking-[0.24em] text-cyan">
                My Account
              </p>
              <h1 className="sport-heading mt-1 truncate text-[26px] leading-tight text-white sm:text-4xl">
                {name}
              </h1>
              <p className="mt-1.5 flex min-w-0 items-center gap-1.5 text-sm text-white/65">
                <Mail size={14} className="shrink-0" aria-hidden />
                <span className="truncate">{user.email}</span>
              </p>
              <p className="mt-3">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white/85 ring-1 ring-white/15">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" aria-hidden />
                  Signed in with {provider}
                </span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5">
            {(isAdmin || isStaff) && (
              <Link
                href="/admin"
                className="slash inline-flex items-center gap-2 bg-accent py-2.5 pl-5 pr-7 text-sm font-black uppercase tracking-wide text-white transition hover:bg-accent-dark"
              >
                <LayoutDashboard size={16} aria-hidden />
                {isAdmin ? "Admin Panel" : "Staff Panel"}
              </Link>
            )}
            <Link
              href="/shop"
              className="inline-flex items-center gap-2 rounded-full border border-white/25 px-5 py-2.5 text-sm font-bold text-white transition hover:border-cyan hover:text-cyan"
            >
              <ShoppingBag size={16} aria-hidden /> Continue Shopping
            </Link>
            <button
              onClick={onSignOut}
              className="inline-flex items-center gap-2 rounded-full border border-white/25 px-5 py-2.5 text-sm font-bold text-white transition hover:border-accent hover:text-pink"
            >
              <LogOut size={16} aria-hidden /> Log Out
            </button>
          </div>
        </div>
      </section>

      {/* Mobile / tablet tab bar */}
      <nav
        className="scrollbar-theme mt-5 flex gap-2 overflow-x-auto pb-1 lg:hidden"
        aria-label="Account"
      >
        {links.map(({ label, href, icon: Icon }) => {
          const active = pathname === href;
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={`flex shrink-0 items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold transition ${
                active
                  ? "bg-brand text-white shadow-lift"
                  : "border border-black/10 bg-white text-ink/70 hover:border-cyan hover:text-ink"
              }`}
            >
              <Icon size={16} aria-hidden /> {label}
            </Link>
          );
        })}
      </nav>

      <div className="mt-6 grid items-start gap-6 lg:mt-8 lg:grid-cols-[248px_minmax(0,1fr)]">
        {/* Desktop sidebar */}
        <aside className="sticky top-24 hidden overflow-hidden rounded-[24px] border border-black/[0.06] bg-white shadow-card lg:block">
          <nav className="p-2.5" aria-label="Account">
            {links.map(({ label, href, icon: Icon }) => {
              const active = pathname === href;
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={`relative flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-bold transition ${
                    active ? "bg-brand text-white shadow" : "text-ink/65 hover:bg-sand hover:text-ink"
                  }`}
                >
                  {active && (
                    <span
                      className="absolute left-0 top-1/2 h-6 w-1 -translate-y-1/2 rounded-r-full bg-gradient-to-b from-cyan via-accent to-gold"
                      aria-hidden
                    />
                  )}
                  <Icon size={18} className={active ? "text-cyan" : ""} aria-hidden />
                  {label}
                </Link>
              );
            })}
          </nav>
          <div className="border-t border-black/[0.06] p-2.5">
            <button
              onClick={onSignOut}
              className="flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-left text-sm font-bold text-ink/65 transition hover:bg-red-50 hover:text-accent"
            >
              <LogOut size={18} aria-hidden /> Log Out
            </button>
          </div>
          <div className="relative overflow-hidden bg-brand px-5 py-5">
            <div className="speed-lines pointer-events-none absolute inset-0" aria-hidden />
            <div className="relative flex items-center gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/logo.png" alt="" className="h-11 w-11 shrink-0 object-contain" />
              <p className="text-xs font-semibold leading-relaxed text-white/75">
                Wear the game.
                <span className="block text-white">New jerseys drop in the shop.</span>
              </p>
            </div>
          </div>
        </aside>

        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}

export default function AccountShellLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<AccountSkeleton />}>
      <AccountShell>{children}</AccountShell>
    </Suspense>
  );
}
