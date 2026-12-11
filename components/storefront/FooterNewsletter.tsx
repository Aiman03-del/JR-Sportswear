"use client";
import { useState } from "react";
import { toast } from "sonner";
import { CheckCircle2, Mail } from "../icons";
import { Button } from "@/components/ui/button";
import { subscribeNewsletter } from "@/lib/api";

// Compact footer newsletter row with toast feedback.
export function FooterNewsletter() {
  const [email, setEmail] = useState("");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      toast.error("Please enter a valid email address.");
      return;
    }
    setBusy(true);
    subscribeNewsletter(email)
      .then((r) => {
        // Only reached when the row really saved (or already existed).
        setDone(true);
        toast.success(r === "duplicate" ? "You are already subscribed" : "Subscribed!", {
          description: r === "duplicate"
            ? "This email is already on the list."
            : "New drop alerts will land in your inbox.",
        });
      })
      .catch((e) => toast.error("Could not subscribe", {
        description: e instanceof Error ? e.message : "Please try again in a little while.",
      }))
      .finally(() => setBusy(false));
  };

  return (
    <div>
      <p className="text-sm font-bold uppercase tracking-wider text-white">New Drop Alerts</p>
      <p className="mt-4 text-sm leading-relaxed">
        New season kits and retro restocks — straight to your inbox. No spam.
      </p>
      {done ? (
        <p className="mt-4 flex items-center gap-2 text-sm font-bold text-gold">
          <CheckCircle2 size={17} aria-hidden /> Thanks! You are on the list.
        </p>
      ) : (
        <form onSubmit={submit} className="mt-4 flex max-w-sm overflow-hidden rounded-xl bg-white p-1.5">
          <label className="sr-only" htmlFor="footer-newsletter-email">Email address</label>
          <span className="flex items-center pl-2.5 text-ink/40"><Mail size={16} aria-hidden /></span>
          <input
            id="footer-newsletter-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Your email address"
            className="w-full min-w-0 px-2.5 text-sm text-ink outline-none placeholder:text-ink/40"
          />
          <Button type="submit" variant="destructive" size="sm" loading={busy} className="shrink-0">
            Subscribe
          </Button>
        </form>
      )}
    </div>
  );
}
export default FooterNewsletter;
