"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { toast } from "sonner";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  KeyRound,
  Loader2,
  Mail,
  Phone,
  Save,
  ShieldCheck,
  User,
} from "../../../components/icons";
import { useAuth, userAvatarUrl, userDisplayName } from "@/lib/auth";
import { SectionHeader } from "@/components/account/AccountUI";

export default function AccountSettingsPage() {
  const { user, updateProfile } = useAuth();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!user) return;
    setName(userDisplayName(user));
    setPhone((user.user_metadata?.phone as string) || "");
  }, [user]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    setSaved(false);
    try {
      await updateProfile(name, phone);
      setSaved(true);
      toast.success("Profile saved");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not save your profile.";
      setError(msg);
      toast.error("Could not save profile", { description: msg });
    } finally {
      setBusy(false);
    }
  };

  const avatar = user ? userAvatarUrl(user) : null;
  const displayName = user ? userDisplayName(user) : "";
  const initials = displayName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
  const provider = user?.app_metadata?.provider === "google" ? "Google" : "Email";

  const input =
    "w-full rounded-2xl border border-black/10 bg-sand/60 py-3 pl-11 pr-4 text-sm font-medium text-ink outline-none transition placeholder:text-ink/35 focus:border-cyan focus:bg-white focus:ring-4 focus:ring-cyan/15 disabled:cursor-not-allowed disabled:opacity-60";
  const label = "mb-2 block text-[11px] font-black uppercase tracking-[0.16em] text-ink/50";

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className="space-y-6"
    >
      <SectionHeader
        eyebrow="Profile"
        title="Account Settings"
        note="Keep your name and mobile number up to date for faster checkout."
      />

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_300px]">
        {/* Edit form */}
        <form
          onSubmit={submit}
          className="overflow-hidden rounded-[24px] border border-black/[0.06] bg-white shadow-card"
        >
          <div className="h-1 bg-gradient-to-r from-cyan via-accent to-gold" aria-hidden />
          <div className="space-y-5 p-5 sm:p-7">
            <div>
              <label htmlFor="account-email" className={label}>
                Email
              </label>
              <div className="relative">
                <Mail
                  size={17}
                  aria-hidden
                  className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink/35"
                />
                <input id="account-email" value={user?.email ?? ""} disabled className={input} />
              </div>
              <span className="mt-2 block text-xs text-ink/45">
                Email is your login ID and cannot be changed here.
              </span>
            </div>

            <div>
              <label htmlFor="account-name" className={label}>
                Full Name
              </label>
              <div className="relative">
                <User
                  size={17}
                  aria-hidden
                  className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink/35"
                />
                <input
                  id="account-name"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoComplete="name"
                  placeholder="Your full name"
                  className={input}
                />
              </div>
            </div>

            <div>
              <label htmlFor="account-phone" className={label}>
                Mobile Number
              </label>
              <div className="relative">
                <Phone
                  size={17}
                  aria-hidden
                  className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink/35"
                />
                <input
                  id="account-phone"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  autoComplete="tel"
                  placeholder="01XXX-XXXXXX"
                  pattern="[0-9+\- ]{0,15}"
                  className={input}
                />
              </div>
              <span className="mt-2 block text-xs text-ink/45">
                Used for delivery updates and order tracking.
              </span>
            </div>

            {error && (
              <p
                role="alert"
                className="flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
              >
                <AlertTriangle size={17} className="mt-0.5 shrink-0" aria-hidden /> {error}
              </p>
            )}
            {saved && (
              <p className="flex items-start gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">
                <CheckCircle2 size={17} className="mt-0.5 shrink-0" aria-hidden /> Profile saved.
              </p>
            )}

            <button
              disabled={busy}
              className="slash inline-flex min-w-0 max-w-full flex-wrap items-center justify-center gap-2 break-words bg-accent py-3.5 pl-5 pr-7 text-center text-[13px] font-black uppercase leading-snug tracking-wide text-white shadow-lift transition hover:bg-accent-dark disabled:cursor-not-allowed disabled:opacity-60 sm:pl-7 sm:pr-9 sm:text-sm"
            >
              {busy ? (
                <Loader2 size={17} className="animate-spin" aria-hidden />
              ) : (
                <Save size={17} aria-hidden />
              )}
              {busy ? "Saving…" : "Save Changes"}
            </button>
          </div>
        </form>

        {/* Side column */}
        <div className="space-y-5">
          <section className="relative overflow-hidden rounded-[24px] bg-brand p-6 text-center shadow-lift">
            <div className="speed-lines pointer-events-none absolute inset-0" aria-hidden />
            <div
              className="pointer-events-none absolute -right-12 -top-16 h-40 w-40 rounded-full bg-accent/30 blur-3xl"
              aria-hidden
            />
            <div className="relative">
              <span className="relative inline-block">
                <span
                  className="absolute -inset-1 rounded-full bg-gradient-to-tr from-cyan via-accent to-gold"
                  aria-hidden
                />
                {avatar ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={avatar}
                    alt=""
                    className="relative h-20 w-20 rounded-full object-cover ring-4 ring-brand"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <span className="relative flex h-20 w-20 items-center justify-center rounded-full bg-brand-dark font-display text-2xl font-black uppercase italic text-white ring-4 ring-brand">
                    {initials || "JR"}
                  </span>
                )}
              </span>
              <p className="sport-heading mt-4 truncate text-xl text-white">{displayName}</p>
              <p className="mt-1 truncate text-sm text-white/60">{user?.email}</p>
              <p className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white/85 ring-1 ring-white/15">
                <ShieldCheck size={12} className="text-cyan" aria-hidden />
                Signed in with {provider}
              </p>
            </div>
          </section>

          <section className="rounded-[24px] border border-black/[0.06] bg-white p-6 shadow-card">
            <span className="inline-flex rounded-2xl bg-cyan-light p-3 text-cyan-dark">
              <KeyRound size={21} aria-hidden />
            </span>
            <h3 className="sport-heading mt-4 text-lg text-ink">Password</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-ink/55">
              Want to change your password? We will email you a secure reset link.
            </p>
            <Link
              href="/forgot-password"
              className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-cyan-dark transition hover:text-accent"
            >
              Send a password reset link <ArrowRight size={15} aria-hidden />
            </Link>
          </section>
        </div>
      </div>
    </motion.div>
  );
}
