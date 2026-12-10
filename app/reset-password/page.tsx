"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2 } from "../../components/icons";
import { useAuth } from "@/lib/auth";
import { toast } from "sonner";

export default function ResetPasswordPage() {
  const { user, loading, updatePassword } = useAuth();
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await updatePassword(password);
      setDone(true);
      toast.success("Password updated");
      setTimeout(() => router.push("/account"), 1200);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not update the password.";
      setError(msg);
      toast.error("Password update failed", { description: msg });
    } finally {
      setBusy(false);
    }
  };

  const input =
    "w-full rounded-lg border border-black/15 px-3.5 py-2.5 text-sm outline-none transition focus:border-brand";

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <div className="rounded-3xl border border-black/[0.06] bg-white p-7 shadow-card sm:p-8">
        <h1 className="font-display text-2xl font-extrabold tracking-tight">Set a new password</h1>
        {loading ? (
          <p className="mt-4 text-sm text-ink/60">Checking your reset link…</p>
        ) : done ? (
          <p className="mt-5 flex gap-2.5 rounded-xl bg-brand-light px-4 py-3 text-sm font-medium text-brand">
            <CheckCircle2 size={18} className="shrink-0" /> Password updated. Taking you to your account…
          </p>
        ) : !user ? (
          <>
            <p className="mt-3 text-sm leading-relaxed text-ink/65">
              This page works from the password-reset link we email you. The link may have
              expired — request a fresh one from the login page.
            </p>
            <Link href="/login" className="mt-5 inline-block rounded-lg bg-brand px-5 py-2.5 font-semibold text-white">
              Go to Login
            </Link>
          </>
        ) : (
          <form onSubmit={submit} className="mt-5 space-y-4">
            <p className="text-sm text-ink/65">For account <b>{user.email}</b></p>
            <label className="block text-sm font-medium">New Password
              <input required type="password" minLength={6} value={password}
                onChange={(e) => setPassword(e.target.value)} autoComplete="new-password"
                className={`${input} mt-1.5`} placeholder="••••••••" />
            </label>
            <label className="block text-sm font-medium">Confirm Password
              <input required type="password" minLength={6} value={confirm}
                onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password"
                className={`${input} mt-1.5`} placeholder="••••••••" />
            </label>
            {error && <p className="rounded-lg bg-red-50 px-3 py-2.5 text-sm font-medium text-accent">{error}</p>}
            <button disabled={busy}
              className="w-full rounded-xl bg-brand py-3 font-bold text-white transition hover:bg-brand-dark disabled:opacity-60">
              {busy ? "Updating…" : "Update Password"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
