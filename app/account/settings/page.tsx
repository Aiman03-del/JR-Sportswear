"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2 } from "../../../components/icons";
import { useAuth, userDisplayName } from "@/lib/auth";
import { toast } from "sonner";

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

  const input =
    "w-full rounded-lg border border-black/15 bg-white px-3.5 py-2.5 text-sm outline-none transition focus:border-brand disabled:opacity-60";

  return (
    <div className="max-w-xl">
      <h2 className="font-display text-xl font-extrabold tracking-tight">Account Settings</h2>
      <form onSubmit={submit} className="mt-5 space-y-4 rounded-2xl border border-black/[0.06] bg-white p-6 shadow-card">
        <label className="block text-sm font-medium">Email
          <input value={user?.email ?? ""} disabled className={`${input} mt-1.5 bg-sand/60`} />
          <span className="mt-1 block text-xs text-ink/50">Email is your login ID and cannot be changed here.</span>
        </label>
        <label className="block text-sm font-medium">Full Name
          <input required value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" className={`${input} mt-1.5`} />
        </label>
        <label className="block text-sm font-medium">Mobile Number
          <input value={phone} onChange={(e) => setPhone(e.target.value)} autoComplete="tel"
            placeholder="01XXX-XXXXXX" pattern="[0-9+\- ]{0,15}" className={`${input} mt-1.5`} />
        </label>
        {error && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-accent">{error}</p>}
        {saved && (
          <p className="flex gap-2 rounded-xl bg-brand-light px-4 py-3 text-sm font-medium text-brand">
            <CheckCircle2 size={17} className="mt-0.5 shrink-0" /> Profile saved.
          </p>
        )}
        <button disabled={busy} className="rounded-xl bg-brand px-6 py-3 font-bold text-white transition hover:bg-brand-dark disabled:opacity-60">
          {busy ? "Saving…" : "Save Changes"}
        </button>
      </form>
      <p className="mt-5 text-sm text-ink/60">
        Want to change your password?{" "}
        <Link href="/forgot-password" className="font-bold text-brand hover:underline">
          Send a password reset link
        </Link>
      </p>
    </div>
  );
}
