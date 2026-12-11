"use client";
import { toast } from "sonner";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, Heart, LayoutDashboard, LogOut, Menu, PackageSearch, Search, ShoppingCart, User, X } from "./icons";
import { useShop } from "@/lib/store";
import { useAuth, userAvatarUrl, userDisplayName } from "@/lib/auth";
import Logo from "./Logo";
import { IconTip } from "@/components/ui/tooltip";
import { announceOverlay, useCloseOnOtherOverlay, useOutsideClose } from "@/lib/overlay";

import { useCategories } from "@/lib/use-categories";
import { useSiteSettings } from "@/lib/settings";

function useTicker() {
  const { settings } = useSiteSettings();
  return [
    settings.announcement && settings.announcement !== "Cash on delivery all over Bangladesh"
      ? settings.announcement
      : `Cash on delivery all over Bangladesh · Delivery Tk ${settings.deliveryInsideDhaka} inside ${settings.city} · Tk ${settings.deliveryOutsideDhaka} outside ${settings.city}`,
    "Player-version premium quality",
    "7-day easy size exchange",
    settings.bkashNumber ? `bKash: ${settings.bkashNumber}` : "Pay with bKash or cash",
    settings.phone ? `Call: ${settings.phone}` : "",
    settings.whatsappNumber ? `WhatsApp: ${settings.whatsappNumber}` : "",
  ].filter(Boolean);
}

export default function Header() {
  const TICKER = useTicker();
  const categories = useCategories();
  const NAV = [
    { label: "Home", href: "/" },
    { label: "Shop All", href: "/shop" },
    ...categories.slice(0, 3).map((c) => ({ label: c.name, href: `/category/${c.slug}` })),
    { label: "Custom Jersey", href: "/custom-jersey" },
    { label: "Track Order", href: "/track" },
  ];
  const { cartCount, wishlist, setCartOpen } = useShop();
  const { user, loading: authLoading, isAdmin, isStaff, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [q, setQ] = useState("");
  const [scrolled, setScrolled] = useState(false);
  const router = useRouter();
  const pathname = usePathname();

  const headerRef = useRef<HTMLElement>(null);
  const accountRef = useRef<HTMLDivElement>(null);
  // Close on route change, outside tap, Escape, or another overlay opening
  // (e.g. ASK JR chat) — only one overlay open at a time.
  useEffect(() => { setAccountOpen(false); setOpen(false); }, [pathname]);
  useOutsideClose(headerRef, open, () => setOpen(false));
  useOutsideClose(accountRef, accountOpen, () => setAccountOpen(false));
  useCloseOnOtherOverlay("mobile-menu", () => setOpen(false));
  useCloseOnOtherOverlay("account", () => setAccountOpen(false));

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  if (pathname.startsWith("/admin")) return null;

  const avatar = userAvatarUrl(user);
  const displayName = userDisplayName(user);

  const onSignOut = async () => {
    setAccountOpen(false);
    setOpen(false);
    await signOut();
    toast.success("Logged out", { description: "See you soon!" });
    router.push("/");
    router.refresh();
  };

  const search = (e: React.FormEvent) => {
    e.preventDefault();
    router.push(q.trim() ? `/shop?q=${encodeURIComponent(q.trim())}` : "/shop");
    setOpen(false);
  };

  return (
    <header ref={headerRef} className={`sticky top-0 z-40 transition-shadow duration-300 ${scrolled ? "shadow-[0_10px_30px_-12px_rgba(6,35,27,.45)]" : ""}`}>
      {/* Announcement marquee */}
      <div className="marquee-mask relative max-w-full overflow-hidden bg-gradient-to-r from-cyan-dark via-accent to-gold py-1.5 text-white">
        <div className="animate-marquee flex w-max max-w-none items-center whitespace-nowrap text-[11px] font-semibold uppercase tracking-[0.14em]">
          {[0, 1].map((copy) => (
            <div key={copy} aria-hidden={copy === 1 || undefined}
              className="flex shrink-0 items-center gap-10 pl-4 pr-6">
              {TICKER.map((t, i) => (
                <span key={i} className="flex shrink-0 items-center gap-10">
                  {t} <span aria-hidden className="h-1 w-1 shrink-0 rounded-full bg-gold" />
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      <div className="bg-brand text-white">
        <div className={`mx-auto flex w-full min-w-0 max-w-7xl items-center gap-2 px-3 sm:gap-3 sm:px-4 transition-all duration-300 ${scrolled ? "py-2" : "py-3.5"}`}>
          <IconTip label={open ? "Close menu" : "Open menu"} side="bottom">
            <button className="rounded-lg p-1.5 transition hover:bg-white/10 lg:hidden" onClick={() => { if (!open) announceOverlay("mobile-menu"); setOpen(!open); }} aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open}>
              {open ? <X aria-hidden /> : <Menu aria-hidden />}
            </button>
          </IconTip>
          <Logo showText={false} markClassName="h-12 w-12 sm:h-14 sm:w-14" />
          <form onSubmit={search} className="mx-4 hidden flex-1 md:flex">
            <div className="relative w-full max-w-xl">
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search jerseys — Real Madrid, Argentina, Bangladesh…"
                className="w-full rounded-full py-2.5 pl-4 pr-11 text-sm text-ink outline-none ring-gold/0 transition focus:ring-4 focus:ring-gold/30"
              />
              <IconTip label="Search" side="bottom">
                <button className="absolute right-1 top-1 rounded-full bg-accent p-2 text-white transition hover:bg-accent-dark" aria-label="Search">
                  <Search size={16} aria-hidden />
                </button>
              </IconTip>
            </div>
          </form>
          <div className="ml-auto flex min-w-0 shrink items-center gap-1 sm:gap-2">
            <IconTip label="Track order" side="bottom">
              <Link href="/track" aria-label="Track order" className="hidden items-center gap-1.5 rounded-lg px-2 py-2 text-sm font-medium transition hover:bg-white/10 sm:flex">
                <PackageSearch size={20} aria-hidden /> <span className="hidden xl:inline">Track</span>
              </Link>
            </IconTip>
            <IconTip label="Wishlist" side="bottom">
              <Link href="/wishlist" className="relative hidden rounded-lg p-2 min-[420px]:block transition hover:bg-white/10" aria-label="Wishlist">
                <Heart size={21} aria-hidden />
                {wishlist.length > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 rounded-full bg-accent px-1.5 text-[11px] font-bold">{wishlist.length}</span>
                )}
              </Link>
            </IconTip>
            {!authLoading && !user && (
              <Link href="/login" className="flex min-w-0 max-w-full items-center gap-1.5 whitespace-nowrap rounded-full bg-white px-3 py-2 text-sm font-bold text-brand shadow transition hover:bg-brand-light sm:px-3.5">
                <User size={16} /> Login
              </Link>
            )}
            {!authLoading && user && (
              <div ref={accountRef} className="relative min-w-0">
                <IconTip label="Account" side="bottom">
                <button onClick={() => { if (!accountOpen) announceOverlay("account"); setAccountOpen(!accountOpen); }} aria-haspopup="menu" aria-expanded={accountOpen} aria-label="Account menu"
                  className="flex min-w-0 max-w-full items-center gap-2 rounded-full py-1.5 pl-1.5 pr-2.5 text-sm font-semibold transition hover:bg-white/10">
                  {avatar ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={avatar} alt="" className="h-7 w-7 rounded-full object-cover" referrerPolicy="no-referrer" />
                  ) : (
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-xs font-black text-brand">
                      {displayName.slice(0, 1).toUpperCase()}
                    </span>
                  )}
                  <span className="hidden max-w-[110px] truncate xl:inline">{displayName}</span>
                  <ChevronDown size={15} aria-hidden className={`transition-transform ${accountOpen ? "rotate-180" : ""}`} />
                </button>
                </IconTip>
                <AnimatePresence>
                  {accountOpen && (
                    <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 6 }}
                      transition={{ duration: 0.18 }}
                      className="absolute right-0 top-full z-[60] mt-2 w-56 max-w-[calc(100vw-1.5rem)] overflow-hidden rounded-2xl bg-white py-2 text-ink shadow-lift ring-1 ring-black/10">
                      <p className="border-b border-black/5 px-4 pb-2.5 pt-1">
                        <span className="block truncate text-sm font-bold" title={displayName}>{displayName}</span>
                        <span className="block truncate text-xs text-ink/55" title={user.email ?? undefined}>{user.email}</span>
                      </p>
                      <Link href="/account" onClick={() => setAccountOpen(false)}
                        className="flex min-w-0 items-center gap-2.5 px-4 py-2.5 text-sm font-medium leading-snug transition hover:bg-brand-light">
                        <User size={16} className="shrink-0" /> <span className="min-w-0 break-words">My Account</span>
                      </Link>
                      <Link href="/account/orders" onClick={() => setAccountOpen(false)}
                        className="flex min-w-0 items-center gap-2.5 px-4 py-2.5 text-sm font-medium leading-snug transition hover:bg-brand-light">
                        <PackageSearch size={16} className="shrink-0" /> <span className="min-w-0 break-words">My Orders</span>
                      </Link>
                      {(isAdmin || isStaff) && (
                        <Link href="/admin" onClick={() => setAccountOpen(false)}
                          className="flex min-w-0 items-center gap-2.5 px-4 py-2.5 text-sm font-bold leading-snug text-accent transition hover:bg-red-50">
                          <LayoutDashboard size={16} className="shrink-0" /> <span className="min-w-0 break-words">{isStaff ? "Staff Panel" : "Admin Panel"}</span>
                        </Link>
                      )}
                      <button onClick={onSignOut}
                        className="flex w-full min-w-0 items-center gap-2.5 px-4 py-2.5 text-left text-sm font-medium leading-snug transition hover:bg-red-50 hover:text-accent">
                        <LogOut size={16} className="shrink-0" /> <span className="min-w-0 break-words">Logout</span>
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )}
            <IconTip label="Cart" side="bottom">
            <motion.button
              whileTap={{ scale: 0.9 }}
              onClick={() => { announceOverlay("cart"); setCartOpen(true); }}
              className="relative rounded-lg p-2 transition hover:bg-white/10"
              aria-label="Open cart"
            >
              <ShoppingCart size={21} aria-hidden />
              <AnimatePresence>
                {cartCount > 0 && (
                  <motion.span
                    key={cartCount}
                    initial={{ scale: 0.4 }}
                    animate={{ scale: [1.45, 1] }}
                    transition={{ duration: 0.35, ease: "easeOut" }}
                    className="absolute -right-0.5 -top-0.5 rounded-full bg-accent px-1.5 text-[11px] font-bold"
                  >
                    {cartCount}
                  </motion.span>
                )}
              </AnimatePresence>
            </motion.button>
            </IconTip>
          </div>
        </div>
        <nav className="hidden border-t border-white/10 lg:block">
          <div className="mx-auto flex max-w-7xl items-center gap-1 px-4">
            {NAV.map((n) => (
              <Link
                key={n.label}
                href={n.href}
                className="relative px-3 py-2.5 text-sm font-semibold text-white/85 transition hover:text-white after:absolute after:inset-x-3 after:bottom-1.5 after:h-0.5 after:origin-left after:scale-x-0 after:bg-cyan after:transition-transform after:duration-300 hover:after:scale-x-100"
              >
                {n.label}
              </Link>
            ))}
          </div>
        </nav>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden border-b bg-white lg:hidden"
          >
            <div className="px-4 py-3">
              <form onSubmit={search} className="mb-2 flex md:hidden">
                <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search jerseys…"
                  className="w-full rounded-l-xl border border-black/15 px-3 py-2.5 text-sm outline-none focus:border-brand" />
                <IconTip label="Search" side="bottom">
                  <button className="rounded-r-xl bg-accent px-3.5 text-white" aria-label="Search"><Search size={16} aria-hidden /></button>
                </IconTip>
              </form>
              {NAV.map((n) => (
                <Link key={n.label} href={n.href} onClick={() => setOpen(false)} className="block border-b border-black/5 py-3 text-sm font-semibold">
                  {n.label}
                </Link>
              ))}
              {!authLoading && !user && (
                <div className="flex gap-2.5 py-3.5">
                  <Link href="/login" onClick={() => setOpen(false)} className="min-w-0 flex-1 break-words rounded-lg bg-brand px-2 py-2.5 text-center text-sm font-bold leading-snug text-white">Login</Link>
                  <Link href="/signup" onClick={() => setOpen(false)} className="min-w-0 flex-1 break-words rounded-lg border border-black/20 px-2 py-2.5 text-center text-sm font-bold leading-snug">Create Account</Link>
                </div>
              )}
              {!authLoading && user && (
                <div className="border-t border-black/5 py-2">
                  <p className="flex items-center gap-2.5 py-2 text-sm">
                    {avatar ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={avatar} alt="" className="h-8 w-8 rounded-full object-cover" referrerPolicy="no-referrer" />
                    ) : (
                      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand text-xs font-black text-white">{displayName.slice(0, 1).toUpperCase()}</span>
                    )}
                    <span className="min-w-0">
                      <span className="block truncate font-bold" title={displayName}>{displayName}</span>
                      <span className="block truncate text-xs text-ink/55" title={user.email ?? undefined}>{user.email}</span>
                    </span>
                  </p>
                  <Link href="/account" onClick={() => setOpen(false)} className="block py-2.5 text-sm font-semibold">My Account</Link>
                  <Link href="/account/orders" onClick={() => setOpen(false)} className="block py-2.5 text-sm font-semibold">My Orders</Link>
                  <Link href="/wishlist" onClick={() => setOpen(false)} className="block py-2.5 text-sm font-semibold">My Wishlist</Link>
                  <Link href="/cart" onClick={() => setOpen(false)} className="block py-2.5 text-sm font-semibold">My Cart</Link>
                  {(isAdmin || isStaff) && (
                    <Link href="/admin" onClick={() => setOpen(false)} className="block py-2.5 text-sm font-bold text-accent">{isStaff ? "Staff Panel" : "Admin Panel"}</Link>
                  )}
                  <button onClick={onSignOut} className="block py-2.5 text-left text-sm font-semibold text-accent">Logout</button>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
