"use client";
import { toast } from "sonner";
import { Suspense, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { LayoutDashboard, LogOut, PackageSearch, Settings, ShieldCheck, ShoppingBag, User } from "../icons";
import { useAuth, userAvatarUrl, userDisplayName } from "@/lib/auth";

// Private area: middleware.ts redirects logged-out visitors to /login
// before this renders (when Supabase is configured). This client guard is
// the second layer and also covers the not-configured case.
function AccountShell({ children }: { children: ReactNode }) {
  const { user, loading, isAdmin, signOut } = useAuth();
  const pathname = usePathname();
  const params = useSearchParams();
  const router = useRouter();

  if (loading)
    return <p className="py-24 text-center font-medium text-ink/50">Loading your account…</p>;

  if (!user)
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <ShoppingBag size={44} className="mx-auto text-brand/40" />
        <h1 className="mt-4 font-display text-2xl font-extrabold tracking-tight">You are not logged in</h1>
        <p className="mt-2 text-sm leading-relaxed text-ink/60">
          Log in with Google or email to see your orders here. You can still shop and
          check out as a guest without an account.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link href={`/login?next=${encodeURIComponent(pathname)}`} className="rounded-lg bg-brand px-5 py-2.5 font-semibold text-white">Log In</Link>
          <Link href={`/signup?next=${encodeURIComponent(pathname)}`} className="rounded-lg border border-black/20 bg-white px-5 py-2.5 font-semibold">Create Account</Link>
        </div>
      </div>
    );

  const avatar = userAvatarUrl(user);
  const name = userDisplayName(user);
  const provider = user.app_metadata?.provider === "google" ? "Google" : "Email";
  const notAuthorized = params.get("error") === "not-authorized";

  const links = [
    { label: "Overview", href: "/account", icon: User },
    { label: "My Orders", href: "/account/orders", icon: PackageSearch },
    { label: "Settings", href: "/account/settings", icon: Settings },
  ];

  const onSignOut = async () => {
    await signOut();
    toast.success("Logged out", { description: "See you soon!" });
    router.push("/");
    router.refresh();
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:py-16">
      {notAuthorized && !isAdmin && (
        <p className="mb-6 rounded-2xl bg-red-50 px-5 py-4 text-sm font-medium text-accent">
          That page is for the store admin only. You are signed in as {user.email}.
        </p>
      )}
      <div className="flex flex-wrap items-center gap-4 rounded-3xl border border-black/[0.06] bg-white p-6 shadow-card">
        {avatar ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={avatar} alt="" className="h-16 w-16 rounded-full object-cover" referrerPolicy="no-referrer" />
        ) : (
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-brand font-display text-xl font-black text-white">
            {name.slice(0, 1).toUpperCase()}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <h1 className="truncate font-display text-2xl font-extrabold tracking-tight">{name}</h1>
          <p className="truncate text-sm text-ink/60">{user.email}</p>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-xs font-semibold">
            <span className="rounded-full bg-brand-light px-2.5 py-1 text-brand">Signed in with {provider}</span>
            {isAdmin && (
              <span className="flex items-center gap-1 rounded-full bg-accent px-2.5 py-1 text-white">
                <ShieldCheck size={12} /> Admin
              </span>
            )}
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          {isAdmin && (
            <Link href="/admin" className="flex items-center gap-2 rounded-lg bg-accent px-4 py-2.5 text-sm font-bold text-white transition hover:bg-accent-dark">
              <LayoutDashboard size={16} /> Admin Panel
            </Link>
          )}
          <button onClick={onSignOut} className="flex items-center gap-2 rounded-lg border border-black/20 bg-white px-4 py-2.5 text-sm font-bold transition hover:border-accent hover:text-accent">
            <LogOut size={16} /> Log Out
          </button>
        </div>
      </div>

      <nav className="mt-6 flex gap-2 overflow-x-auto" aria-label="Account">
        {links.map(({ label, href, icon: Icon }) => {
          const active = pathname === href;
          return (
            <Link
              key={href}
              href={href}
              className={`flex shrink-0 items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold transition ${
                active ? "bg-brand text-white shadow" : "border border-black/10 bg-white hover:border-brand hover:text-brand"
              }`}
            >
              <Icon size={16} /> {label}
            </Link>
          );
        })}
      </nav>

      <div className="mt-8">{children}</div>
    </div>
  );
}

export default function AccountShellLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<p className="py-24 text-center text-ink/50">Loading your account…</p>}>
      <AccountShell>{children}</AccountShell>
    </Suspense>
  );
}
