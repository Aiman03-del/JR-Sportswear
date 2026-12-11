"use client";
import { toast } from "sonner";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  AlertTriangle, ChevronRight, ExternalLink, Layers, LayoutDashboard, Loader2, LogOut,
  Grid, Mail, Menu, MessageSquare, Package, PlusCircle, Search, Settings, ShieldAlert, ShoppingBag,
  Store, Tag, Users, X,
} from "../icons";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import Logo from "@/components/Logo";
import { ADMIN_EMAILS, useAuth, userAvatarUrl, userDisplayName } from "@/lib/auth";
import { GoogleIcon } from "@/components/AuthForm";
import { isSupabaseConfigured } from "@/lib/supabase";
import { IconTip } from "@/components/ui/tooltip";
import { announceOverlay, useCloseOnOtherOverlay } from "@/lib/overlay";
import AdminAiAssistant from "./AdminAiAssistant";

// Private admin area. Layer 1: middleware.ts redirects non-admins before
// render. Layer 2: this client guard. Layer 3: Supabase RLS admin-only
// writes. Only the admin accounts may manage the store.
//
// Layout: desktop (>=1024px) sidebar is a full-height (100dvh) flex column
// that never scrolls with the page; the main column scrolls separately.
// Mobile (<1024px): slide-in drawer, min(320px, 85vw), internal scroll.

const NAV = [
  { label: "Dashboard", href: "/admin", icon: LayoutDashboard },
  { label: "Products", href: "/admin/products", icon: Package },
  { label: "Add Product", href: "/admin/products/new", icon: PlusCircle },
  { label: "Bulk Add", href: "/admin/products/bulk", icon: Layers },
  { label: "Orders", href: "/admin/orders", icon: ShoppingBag },
  { label: "Categories", href: "/admin/categories", icon: Grid, adminOnly: true },
  { label: "Coupons", href: "/admin/coupons", icon: Tag },
  { label: "Users", href: "/admin/users", icon: Users, adminOnly: true },
  { label: "Reviews", href: "/admin/reviews", icon: MessageSquare },
  { label: "Subscribers", href: "/admin/subscribers", icon: Mail },
  { label: "FAQs", href: "/admin/faqs", icon: MessageSquare, adminOnly: true },
  { label: "Team", href: "/admin/admins", icon: ShieldAlert, adminOnly: true },
  { label: "Settings", href: "/admin/settings", icon: Settings, adminOnly: true },
];

const isActive = (pathname: string, href: string) => {
  if (href === "/admin") return pathname === "/admin";
  if (href === "/admin/products")
    return pathname === "/admin/products" || /^\/admin\/products\/[^/]+\/edit$/.test(pathname);
  return pathname === href || pathname.startsWith(`${href}/`);
};

function breadcrumb(pathname: string): { label: string; href?: string }[] {
  if (pathname === "/admin") return [{ label: "Dashboard" }];
  if (pathname === "/admin/products") return [{ label: "Products" }];
  if (pathname === "/admin/products/new")
    return [{ label: "Products", href: "/admin/products" }, { label: "Add Product" }];
  if (pathname === "/admin/products/bulk")
    return [{ label: "Products", href: "/admin/products" }, { label: "Bulk Add" }];
  if (/^\/admin\/products\/[^/]+\/edit$/.test(pathname))
    return [{ label: "Products", href: "/admin/products" }, { label: "Edit Product" }];
  if (pathname === "/admin/orders") return [{ label: "Orders" }];
  if (pathname === "/admin/categories") return [{ label: "Categories" }];
  if (pathname === "/admin/coupons") return [{ label: "Coupons" }];
  if (pathname === "/admin/users") return [{ label: "Users" }];
  if (pathname === "/admin/reviews") return [{ label: "Reviews" }];
  if (pathname === "/admin/subscribers") return [{ label: "Subscribers" }];
  if (pathname === "/admin/faqs") return [{ label: "FAQs" }];
  if (pathname === "/admin/admins") return [{ label: "Team" }];
  if (pathname === "/admin/settings") return [{ label: "Settings" }];
  return [{ label: "Admin" }];
}

export default function AdminShellLayout({ children }: { children: ReactNode }) {
  const { user, loading: authLoading, isAdmin, isStaff, signInWithGoogle, signOut } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const reduce = useReducedMotion();
  const [googleBusy, setGoogleBusy] = useState(false);
  const [authError, setAuthError] = useState("");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [search, setSearch] = useState("");
  // Preserve deep-link query (e.g. /admin/orders?code=JR-123) through login.
  const [nextPath, setNextPath] = useState(pathname);
  useEffect(() => { setNextPath(pathname + window.location.search); }, [pathname]);

  // Close the mobile drawer whenever the route changes; lock body scroll
  // and allow Escape while it is open.
  useEffect(() => setDrawerOpen(false), [pathname]);
  useCloseOnOtherOverlay("admin-drawer", () => setDrawerOpen(false));

  // Middleware bounces staff from admin-only pages with ?error=staff-restricted.
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("error") === "staff-restricted") {
      toast.error("This page is for Admins only", {
        description: "You can do your permitted tasks from the Staff Panel.",
      });
      params.delete("error");
      const qs = params.toString();
      window.history.replaceState(null, "", window.location.pathname + (qs ? `?${qs}` : ""));
    }
  }, [pathname]);
  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setDrawerOpen(false);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [drawerOpen]);

  const logout = async () => {
    await signOut();
    toast.success("Logged out", { description: "See you soon!" });
    router.push("/");
    router.refresh();
  };

  const onGoogle = async () => {
    setGoogleBusy(true);
    setAuthError("");
    try {
      await signInWithGoogle(nextPath.startsWith("/admin") ? nextPath : "/admin");
    } catch (e) {
      setAuthError(e instanceof Error ? e.message : "Google login could not start.");
      setGoogleBusy(false);
    }
  };

  const onSearch = (e: FormEvent) => {
    e.preventDefault();
    const q = search.trim();
    router.push(q ? `/admin/products?q=${encodeURIComponent(q)}` : "/admin/products");
  };

  if (authLoading)
    return (
      <div className="flex min-h-[100dvh] flex-col items-center justify-center gap-4 overflow-x-hidden bg-brand-dark px-4">
        <Logo href={null} />
        <p className="flex items-center gap-2 text-sm font-semibold text-white/75">
          <Loader2 size={16} className="animate-spin" aria-hidden /> Checking your login…
        </p>
      </div>
    );

  if (!user || (!isAdmin && !isStaff))
    return (
      <div className="flex min-h-[100dvh] items-center justify-center overflow-x-hidden bg-brand-dark px-4 py-12">
        <motion.div
          initial={reduce ? false : { opacity: 0, y: 26 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="grid w-full min-w-0 max-w-3xl overflow-hidden rounded-3xl bg-white shadow-2xl md:grid-cols-[1fr_1.1fr]"
        >
          <div className="relative hidden md:block">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/hero.jpg" alt="Premium football jerseys" className="absolute inset-0 h-full w-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-brand-dark/85 via-transparent to-transparent" />
            <p className="absolute bottom-5 left-5 right-5 font-display text-lg font-extrabold leading-snug text-white">
              Manage your jersey store — products, orders and sales in one place.
            </p>
          </div>
          <div className="min-w-0 p-5 sm:p-8">
            <div className="flex justify-center"><Logo dark href={null} /></div>
            <h1 className="mt-3 text-center text-sm font-semibold uppercase tracking-wider text-ink/50">Admin Panel</h1>
            {!user ? (
              <>
                <p className="mt-4 break-words text-center text-sm leading-relaxed text-ink/65">
                  Log in with an admin account (
                  <b className="[overflow-wrap:anywhere]">{ADMIN_EMAILS.join(" / ")}</b>
                  ) using Google or email to manage the store.
                </p>
                {authError && <p role="alert" className="mt-4 rounded-lg bg-red-50 px-3 py-2.5 text-sm font-medium text-accent">{authError}</p>}
                <button
                  onClick={onGoogle}
                  disabled={googleBusy}
                  className="mt-6 flex w-full min-w-0 flex-wrap items-center justify-center gap-3 break-words rounded-xl border border-black/15 bg-white px-4 py-3 text-center font-bold leading-snug shadow-sm transition hover:border-black/30 hover:shadow focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand/20 disabled:opacity-60"
                >
                  <GoogleIcon /> {googleBusy ? "Opening Google…" : "Continue with Google"}
                </button>
                <Link
                  href={`/login?next=${encodeURIComponent(nextPath)}`}
                  className="mt-3 flex w-full min-w-0 flex-wrap items-center justify-center gap-2 break-words rounded-xl bg-brand px-4 py-3 text-center font-bold leading-snug text-white transition hover:bg-brand-dark focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand/30"
                >
                  <Mail size={17} /> Log in with Email
                </Link>
                <p className="mt-4 text-center text-sm text-ink/60">
                  No account yet?{" "}
                  <Link href="/signup?next=/admin" className="font-bold text-brand hover:underline">Create one</Link>{" "}
                  with the admin email.
                </p>
              </>
            ) : (
              <>
                <p className="mt-5 flex gap-2.5 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-accent">
                  <ShieldAlert size={19} className="shrink-0" />
                  <span className="min-w-0 break-words leading-relaxed">
                    <b className="[overflow-wrap:anywhere]">{user.email}</b>{" "}
                    is not authorized for the admin panel. Only{" "}
                    <b className="[overflow-wrap:anywhere]">{ADMIN_EMAILS.join(" / ")}</b>{" "}
                    can manage this store.
                  </span>
                </p>
                <button onClick={logout} className="mt-5 flex w-full min-w-0 flex-wrap items-center justify-center gap-2 break-words rounded-xl bg-brand px-4 py-3 text-center font-bold leading-snug text-white transition hover:bg-brand-dark focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand/30">
                  <LogOut size={17} /> Sign out and use the admin account
                </button>
                <Link href="/account" className="mt-4 block text-center text-sm font-semibold text-brand hover:underline">
                  Go to My Account
                </Link>
              </>
            )}
            <Link href="/" className="mt-5 block text-center text-sm text-ink/50 hover:text-brand">← Back to store</Link>
          </div>
        </motion.div>
      </div>
    );

  const name = userDisplayName(user);
  const avatar = userAvatarUrl(user);
  const initial = (name || user.email || "A").trim().charAt(0).toUpperCase();
  const crumbs = breadcrumb(pathname);

  const avatarEl = (size: string) =>
    avatar ? (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={avatar} alt="" className={`${size} shrink-0 rounded-full object-cover ring-2 ring-white/25`} />
    ) : (
      <span aria-hidden className={`${size} flex shrink-0 items-center justify-center rounded-full bg-accent font-display font-extrabold text-white`}>
        {initial}
      </span>
    );

  const sidebar = (
    <div className="flex h-full min-h-0 min-w-0 flex-col overflow-hidden">
      {/* Brand */}
      <div className="shrink-0 border-b border-white/10 px-5 pb-5 pt-6">
        <Logo href={null} />
        <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-white/80">
          <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
          {isStaff ? "Staff Panel" : "Admin Panel"}
        </span>
      </div>

      {/* Nav */}
      <nav className="scrollbar-dark min-h-0 flex-1 overflow-x-hidden overflow-y-auto px-3 py-4" aria-label="Admin">
        <p className="px-3 pb-2 text-[11px] font-bold uppercase tracking-[0.14em] text-white/40">Menu</p>
        <ul className="space-y-1">
          {NAV.filter((n) => isAdmin || !n.adminOnly).map(({ label, href, icon: Icon }) => {
            const active = isActive(pathname, href);
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={`group relative flex min-w-0 items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/60 ${
                    active
                      ? "bg-white text-brand-dark shadow"
                      : "text-white/75 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  {active && (
                    <span aria-hidden className="absolute left-1.5 top-1/2 h-5 w-1 -translate-y-1/2 rounded-full bg-accent" />
                  )}
                  <Icon size={18} className={`shrink-0 ${active ? "text-accent" : "text-white/55 group-hover:text-white"}`} aria-hidden />
                  <span className="min-w-0 truncate">{label}</span>
                  {active && <ChevronRight size={15} className="ml-auto shrink-0 text-ink/35" aria-hidden />}
                </Link>
              </li>
            );
          })}
        </ul>

        <p className="px-3 pb-2 pt-6 text-[11px] font-bold uppercase tracking-[0.14em] text-white/40">Store</p>
        <Link
          href="/"
          className="flex min-w-0 items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-white/75 transition hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/60"
        >
          <Store size={18} className="shrink-0 text-white/55" aria-hidden />
          <span className="min-w-0 truncate">View Storefront</span>
          <ExternalLink size={13} className="ml-auto shrink-0 text-white/40" aria-hidden />
        </Link>
      </nav>

      {/* Admin identity + sign out */}
      <div className="shrink-0 border-t border-white/10 p-4">
        <div className="flex min-w-0 items-center gap-3 overflow-hidden rounded-2xl bg-white/[0.07] px-3.5 py-3">
          {avatarEl("h-10 w-10 text-sm")}
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-bold text-white" title={name}>{name}</span>
            <span className="block truncate text-xs text-white/55" title={user.email ?? undefined}>{user.email}</span>
          </span>
          <IconTip label="Sign out" side="right">
            <button
              onClick={logout}
              aria-label="Sign out"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-white/70 transition hover:bg-accent hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
            >
              <LogOut size={17} aria-hidden />
            </button>
          </IconTip>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex h-[100dvh] max-h-[100dvh] w-full overflow-hidden bg-[#f3f1ea]">
      {/* Desktop sidebar — always visible, full height, own scroll */}
      <aside className="z-40 hidden h-full w-[264px] shrink-0 overflow-hidden bg-brand-dark text-white lg:block">
        {sidebar}
      </aside>

      {/* Mobile drawer */}
      <AnimatePresence>
        {drawerOpen && (
          <>
            <motion.button
              type="button"
              aria-label="Close menu"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: reduce ? 0 : 0.2 }}
              onClick={() => setDrawerOpen(false)}
              className="fixed inset-0 z-40 bg-ink/55 backdrop-blur-[2px] lg:hidden"
            />
            <motion.aside
              initial={reduce ? false : { x: "-100%" }}
              animate={{ x: 0 }}
              exit={reduce ? undefined : { x: "-100%" }}
              transition={{ type: "tween", duration: reduce ? 0 : 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="fixed inset-y-0 left-0 z-50 h-[100dvh] w-[min(320px,85vw)] max-w-[85vw] overflow-hidden bg-brand-dark text-white shadow-2xl lg:hidden"
              aria-label="Admin menu"
            >
              <IconTip label="Close menu" side="left">
                <button
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Close menu"
                  className="absolute right-3 top-4 flex h-9 w-9 items-center justify-center rounded-lg text-white/70 transition hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
                >
                  <X size={19} aria-hidden />
                </button>
              </IconTip>
              {sidebar}
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Main column */}
      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        {/* Topbar — outside the scrolling content, always visible */}
        <header className="z-30 shrink-0 border-b border-black/[0.07] bg-white/90 backdrop-blur">
          <div className="mx-auto flex h-16 w-full min-w-0 max-w-[1240px] items-center gap-2 px-4 sm:gap-3 sm:px-6 lg:px-8">
            <IconTip label="Open menu" side="bottom">
              <button
                onClick={() => { announceOverlay("admin-drawer"); setDrawerOpen(true); }}
                aria-label="Open admin menu"
                aria-expanded={drawerOpen}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-black/10 bg-white text-ink/75 shadow-sm transition hover:text-brand focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand/20 lg:hidden"
              >
                <Menu size={19} aria-hidden />
              </button>
            </IconTip>

            <nav aria-label="Breadcrumb" className="min-w-0 shrink">
              <ol className="flex items-center gap-1.5 text-sm">
                <li className="hidden text-ink/45 sm:block">Admin</li>
                {crumbs.map((c, i) => (
                  <li key={i} className="flex items-center gap-1.5">
                    <ChevronRight size={14} className="hidden text-ink/30 sm:block" aria-hidden />
                    {c.href ? (
                      <Link href={c.href} className="font-semibold text-ink/55 transition hover:text-brand">
                        {c.label}
                      </Link>
                    ) : (
                      <span aria-current="page" className="truncate font-display font-extrabold tracking-tight text-ink">
                        {c.label}
                      </span>
                    )}
                  </li>
                ))}
              </ol>
            </nav>

            <form onSubmit={onSearch} role="search" className="relative ml-auto hidden w-full max-w-xs md:block">
              <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink/35" aria-hidden />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                type="search"
                placeholder="Search products…"
                aria-label="Search products"
                className="w-full rounded-xl border border-black/10 bg-sand/70 py-2.5 pl-10 pr-3.5 text-sm outline-none transition placeholder:text-ink/40 focus:border-brand focus:bg-white focus:ring-4 focus:ring-brand/10"
              />
            </form>

            <IconTip label="View site" side="bottom">
              <Link
                href="/"
                aria-label="View site"
                className="ml-auto inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-black/10 bg-white text-brand shadow-sm transition hover:border-brand/40 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand/20 md:ml-0"
              >
                <Store size={17} aria-hidden />
              </Link>
            </IconTip>

            <div className="flex shrink-0 items-center gap-2.5 border-l border-black/[0.08] pl-3">
              {avatarEl("h-9 w-9 text-xs")}
              <span className="hidden min-w-0 xl:block">
                <span className="block max-w-[150px] truncate text-sm font-bold leading-tight" title={name}>{name}</span>
                <span className="block text-xs leading-tight text-ink/50">Administrator</span>
              </span>
            </div>
          </div>
        </header>

        {/* Content — scrolls separately from the sidebar */}
        <div className="scrollbar-theme min-h-0 flex-1 overflow-x-hidden overflow-y-auto">
        <main className="mx-auto w-full min-w-0 max-w-[1240px] px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
          {!isSupabaseConfigured && (
            <div className="mb-6 flex gap-3 rounded-2xl border border-amber-300 bg-amber-50 px-5 py-4 text-sm leading-relaxed text-amber-900 shadow-card">
              <AlertTriangle className="mt-0.5 shrink-0" size={19} aria-hidden />
              <p>
                <b>Supabase is not connected yet.</b> Products and orders cannot be loaded or saved until
                the Supabase project is created, <code className="font-semibold">supabase/schema.sql</code> is run,
                and <code className="font-semibold">NEXT_PUBLIC_SUPABASE_URL</code> +{" "}
                <code className="font-semibold">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> are set in Vercel
                (see README). The shop shows an empty catalogue until then.
              </p>
            </div>
          )}
          <motion.div
            key={pathname}
            initial={reduce ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: reduce ? 0 : 0.3, ease: [0.22, 1, 0.36, 1] }}
          >
            {children}
          </motion.div>
          <footer className="mt-10 break-words border-t border-black/[0.06] px-2 pt-5 text-center text-xs leading-relaxed text-ink/40">
            JR Sportswear Admin · Products and orders are stored in Supabase · Only{" "}
            <span className="[overflow-wrap:anywhere]">{ADMIN_EMAILS.join(" / ")}</span>{" "}
            can sign in here
          </footer>
        </main>
        </div>
      </div>
      <AdminAiAssistant />
    </div>
  );
}
