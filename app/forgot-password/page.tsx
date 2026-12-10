"use client";
import { useState } from "react";
import Link from "next/link";
import { AlertTriangle, CheckCircle2, Mail } from "../../components/icons";
import { motion } from "framer-motion";
import { useAuth } from "@/lib/auth";
import Logo from "@/components/Logo";
import { toast } from "sonner";

export default function ForgotPasswordPage() {
  const { configured, resetPassword } = useAuth();
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await resetPassword(email);
      setSent(true);
      toast.success("Reset email sent", { description: "Check your inbox for the password reset link." });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not send the reset email.";
      setError(msg);
      toast.error("Could not send reset email", { description: msg });
    } finally {
      setBusy(false);
    }
  };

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
          Forgot your password?
        </h1>
        <p className="mt-1.5 text-center text-sm text-ink/60">
          Enter your account email and we will send you a link to set a new password.
        </p>
        {!configured && (
          <p className="mt-5 flex gap-2.5 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            <AlertTriangle size={18} className="mt-0.5 shrink-0" />
            Login is not connected yet. Supabase must be set up first (see README).
          </p>
        )}
        {sent ? (
          <p className="mt-6 flex gap-2.5 rounded-xl bg-brand-light px-4 py-3 text-sm font-medium text-brand">
            <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
            Password reset email sent. Open the link in your inbox to set a new password.
          </p>
        ) : (
          <form onSubmit={submit} className="mt-6 space-y-4">
            <label className="block text-sm font-medium">Email
              <input
                required type="email" value={email} onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com" autoComplete="email" disabled={!configured}
                className="mt-1.5 w-full rounded-lg border border-black/15 px-3.5 py-2.5 text-sm outline-none transition focus:border-brand disabled:opacity-60"
              />
            </label>
            {error && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-accent">{error}</p>}
            <button
              disabled={!configured || busy}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand py-3 font-bold text-white transition hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Mail size={17} /> {busy ? "Sending…" : "Send Reset Link"}
            </button>
          </form>
        )}
        <p className="mt-6 text-center text-sm text-ink/60">
          Remembered it?{" "}
          <Link href="/login" className="font-bold text-brand hover:underline">Back to login</Link>
        </p>
      </motion.div>
    </div>
  );
}
