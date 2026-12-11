"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertTriangle, CheckCircle2, Gift, Mail } from "./icons";
import { site } from "@/lib/site";
import { motion } from "framer-motion";
import { safeNextPath, useAuth } from "@/lib/auth";
import Logo from "./Logo";
import { toast } from "sonner";

export function GoogleIcon({ size = 19 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden>
      <path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.7-.4-3.9z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.6 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.3-2.3 4.3-4.1 5.6l6.2 5.2C36.9 39.2 44 34 44 24c0-1.3-.1-2.7-.4-3.9z" />
    </svg>
  );
}

const input =
  "w-full rounded-lg border border-black/15 px-3.5 py-2.5 text-sm outline-none transition focus:border-brand disabled:opacity-60";

export default function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const { configured, user, loading: authLoading, isAdmin, signInWithGoogle, signInWithEmail, signUpWithEmail, resendConfirmation } = useAuth();
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNextPath(params.get("next"), mode === "login" ? "/account" : "/account");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState<"google" | "email" | "resend" | null>(null);
  const [error, setError] = useState(() => params.get("error") || "");
  const [notice, setNotice] = useState("");
  const isLogin = mode === "login";
  const refCode = (params.get("ref") || "").trim().toUpperCase();
  // Keep the referral code until first login (email confirm / Google),
  // where AuthProvider claims it for the welcome coupon.
  useEffect(() => {
    if (!refCode) return;
    try { localStorage.setItem("jr-ref", refCode); } catch {}
  }, [refCode]);
  const redirected = useRef(false);
  // Client fallback: middleware normally bounces logged-in users away
  // from /login and /signup; this covers client-side navigation too.
  useEffect(() => {
    if (authLoading || !user || redirected.current) return;
    redirected.current = true;
    toast.info("You are already logged in");
    const dest = params.get("next") ? next : isAdmin ? "/admin" : "/account";
    router.replace(dest);
  }, [authLoading, user, isAdmin, next, params, router]);

  const run = async (kind: "google" | "email", fn: () => Promise<void>) => {
    setBusy(kind);
    setError("");
    setNotice("");
    try {
      await fn();
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Something went wrong. Please try again.";
      setError(msg);
      toast.error(isLogin ? "Login failed" : "Sign up failed", { description: msg });
    } finally {
      setBusy(null);
    }
  };

  const onGoogle = () => run("google", () => signInWithGoogle(next));

  const onResend = async () => {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      toast.error("Enter your email first", { description: "Type the email you signed up with, then resend." });
      return;
    }
    setBusy("resend");
    try {
      await resendConfirmation(email, next);
      setError("");
      setNotice("Confirmation email sent again. Open it, confirm your email, then log in. Check spam/junk too.");
      toast.success("Confirmation email resent", { description: "Check your inbox and spam folder." });
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Could not resend the confirmation email.";
      setError(msg);
      toast.error("Could not resend", { description: msg });
    } finally {
      setBusy(null);
    }
  };

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    run("email", async () => {
      if (isLogin) {
        await signInWithEmail(email, password);
        toast.success("Welcome back!", { description: "You are now logged in." });
        router.push(next);
        router.refresh();
      } else {
        const hasSession = await signUpWithEmail(name, email, password, next);
        if (hasSession) {
          toast.success("Account created", { description: "Welcome to JR Sportswear!" });
          router.push(next);
          router.refresh();
        } else {
          setNotice(
            "Account created. We sent a confirmation email — open it, confirm your email, then log in."
          );
          toast.success("Account created", { description: "Check your email to confirm your account." });
        }
      }
    });
  };

  const nextQuery = next !== "/account" ? `?next=${encodeURIComponent(next)}` : "";

  return (
    <div className="mx-auto max-w-md px-4 py-12 sm:py-16">
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        className="rounded-3xl border border-black/[0.06] bg-white p-7 shadow-card sm:p-8"
      >
        <div className="flex justify-center"><Logo dark href={null} /></div>
        <h1 className="mt-5 text-center font-display text-2xl font-extrabold tracking-tight">
          {isLogin ? "Welcome back" : "Create your account"}
        </h1>
        <p className="mt-1.5 text-center text-sm text-ink/60">
          {isLogin
            ? "Log in to see your orders and check out faster."
            : "Sign up to track orders and check out faster. Guest checkout still works without an account."}
        </p>

        {refCode && (
          <p className="mt-5 flex gap-2.5 rounded-xl border border-accent/25 bg-pink-light px-4 py-3 text-sm font-medium text-ink">
            <Gift size={18} className="mt-0.5 shrink-0 text-accent" aria-hidden />
            <span>
              You were invited by a friend. {isLogin ? "Log in" : "Create your account"} and
              you will get a <strong>{site.referral.discountPercent}% welcome coupon</strong>{" "}
              for your first order (min Tk {site.referral.minOrder}).
            </span>
          </p>
        )}
        {!configured && (
          <p className="mt-5 flex gap-2.5 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            <AlertTriangle size={18} className="mt-0.5 shrink-0" />
            Login is not connected yet. Supabase must be set up first (see README) — the shop still works as guest checkout.
          </p>
        )}
        {notice && (
          <p className="mt-5 flex gap-2.5 rounded-xl bg-brand-light px-4 py-3 text-sm font-medium text-brand">
            <CheckCircle2 size={18} className="mt-0.5 shrink-0" /> {notice}
          </p>
        )}
        {error && (
          <p className="mt-5 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-accent">{error}</p>
        )}

        <button
          type="button"
          onClick={onGoogle}
          disabled={!configured || busy !== null}
          className="mt-6 flex w-full items-center justify-center gap-3 rounded-xl border border-black/15 bg-white py-3 font-bold shadow-sm transition hover:border-black/30 hover:shadow disabled:cursor-not-allowed disabled:opacity-60"
        >
          <GoogleIcon /> {busy === "google" ? "Opening Google…" : "Continue with Google"}
        </button>

        <div className="my-5 flex items-center gap-3 text-xs font-semibold uppercase tracking-wider text-ink/40">
          <span className="h-px flex-1 bg-black/10" /> or with email <span className="h-px flex-1 bg-black/10" />
        </div>

        <form onSubmit={onSubmit} className="space-y-4">
          {!isLogin && (
            <label className="block text-sm font-medium">Full Name
              <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name"
                autoComplete="name" className={`${input} mt-1.5`} disabled={!configured} />
            </label>
          )}
          <label className="block text-sm font-medium">Email
            <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com" autoComplete="email" className={`${input} mt-1.5`} disabled={!configured} />
          </label>
          <label className="block text-sm font-medium">Password
            <input required type="password" minLength={6} value={password}
              onChange={(e) => setPassword(e.target.value)} placeholder="••••••••"
              autoComplete={isLogin ? "current-password" : "new-password"}
              className={`${input} mt-1.5`} disabled={!configured} />
          </label>
          {isLogin && (
            <div className="text-right">
              <Link href="/forgot-password" className="text-sm font-semibold text-brand hover:underline">
                Forgot password?
              </Link>
            </div>
          )}
          <button disabled={!configured || busy !== null}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand py-3 font-bold text-white transition hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-60">
            <Mail size={17} />
            {busy === "email" ? "Please wait…" : isLogin ? "Log in with Email" : "Create Account"}
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-ink/60">
          Didn&apos;t get the confirmation email?{" "}
          <button type="button" onClick={onResend} disabled={!configured || busy !== null}
            className="font-bold text-brand hover:underline disabled:cursor-not-allowed disabled:opacity-60">
            {busy === "resend" ? "Resending…" : "Resend confirmation email"}
          </button>
        </p>

        <p className="mt-4 text-center text-sm text-ink/60">
          {isLogin ? (
            <>New to JR Sportswear?{" "}
              <Link href={`/signup${nextQuery}`} className="font-bold text-brand hover:underline">Create an account</Link></>
          ) : (
            <>Already have an account?{" "}
              <Link href={`/login${nextQuery}`} className="font-bold text-brand hover:underline">Log in</Link></>
          )}
        </p>
      </motion.div>
    </div>
  );
}
