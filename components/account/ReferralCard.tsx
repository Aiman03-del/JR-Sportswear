"use client";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  Check,
  Clock,
  Copy,
  FacebookIcon,
  Gift,
  Tag,
  Users,
  WhatsappIcon,
} from "../icons";
import { IconTip } from "@/components/ui/tooltip";
import { Skeleton } from "./AccountUI";
import { getMyCoupons, getMyReferral, type ReferralInfo } from "@/lib/api";
import { site } from "@/lib/site";
import { taka, type Coupon } from "@/lib/types";

/**
 * Referral discount: share /signup?ref=CODE. Friend gets a welcome coupon
 * at signup; the referrer's reward coupon unlocks only after the friend
 * places their first order (pending -> earned).
 */
export default function ReferralCard({ email }: { email: string }) {
  const [info, setInfo] = useState<ReferralInfo | null>(null);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    Promise.all([getMyReferral(), getMyCoupons(email)])
      .then(([r, c]) => {
        if (!live) return;
        setInfo(r);
        setCoupons(c);
      })
      .catch(() => {})
      .finally(() => live && setLoading(false));
    return () => { live = false; };
  }, [email]);

  if (loading)
    return (
      <section className="rounded-[24px] border border-black/[0.06] bg-white p-6 shadow-card">
        <Skeleton className="h-6 w-48" />
        <Skeleton className="mt-4 h-12 w-full" />
        <Skeleton className="mt-3 h-4 w-2/3" />
      </section>
    );
  // Referral tables not set up yet (delta SQL pending) — hide quietly.
  if (!info) return null;

  const origin = typeof window !== "undefined" ? window.location.origin : site.url;
  const link = `${origin}/signup?ref=${info.code}`;
  const shareText = `Shop jerseys at JR Sportswear with my link and get ${site.referral.discountPercent}% off your first order: ${link}`;

  const copy = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(label);
      toast.success("Copied", { description: label });
      setTimeout(() => setCopied(null), 2000);
    } catch {
      toast.error("Copy failed", { description: "Long-press the link to copy it manually." });
    }
  };

  const shareBtn =
    "flex h-11 w-11 items-center justify-center rounded-full text-white transition hover:-translate-y-0.5 hover:shadow-lift";

  return (
    <section className="overflow-hidden rounded-[24px] border border-black/[0.06] bg-white shadow-card">
      <div className="relative overflow-hidden bg-brand px-6 py-5">
        <div className="speed-lines pointer-events-none absolute inset-0" aria-hidden />
        <div className="relative flex flex-wrap items-center justify-between gap-3">
          <h3 className="sport-heading flex items-center gap-2.5 text-xl text-white">
            <span className="rounded-xl bg-accent p-2"><Gift size={18} aria-hidden /></span>
            Refer &amp; Earn
          </h3>
          <span className="rounded-full bg-white/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white/85 ring-1 ring-white/15">
            {info.earned} earned · {info.pending} pending
          </span>
        </div>
        <p className="relative mt-2 max-w-lg text-sm leading-relaxed text-white/65">
          Share your link. Your friend gets {site.referral.discountPercent}% off their
          first order (min {taka(site.referral.minOrder)}), and you get your own{" "}
          {site.referral.discountPercent}% coupon <strong className="text-white">after they place that order</strong>.
        </p>
      </div>

      <div className="space-y-5 p-6">
        {/* Link + share */}
        <div className="flex flex-wrap items-center gap-2.5">
          <code className="min-w-0 flex-1 truncate rounded-xl border border-black/10 bg-sand px-4 py-3 text-sm font-semibold text-ink">
            {link}
          </code>
          <IconTip label="Copy referral link">
            <button
              type="button"
              aria-label="Copy referral link"
              onClick={() => copy(link, "Referral link copied")}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand text-white transition hover:bg-brand-dark"
            >
              {copied === "Referral link copied" ? <Check size={18} aria-hidden /> : <Copy size={18} aria-hidden />}
            </button>
          </IconTip>
          <IconTip label="Share on WhatsApp">
            <a
              href={`https://wa.me/?text=${encodeURIComponent(shareText)}`}
              target="_blank" rel="noreferrer" aria-label="Share on WhatsApp"
              className={`${shareBtn} bg-[#25D366]`}
            >
              <WhatsappIcon size={19} aria-hidden />
            </a>
          </IconTip>
          <IconTip label="Share on Facebook">
            <a
              href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(link)}`}
              target="_blank" rel="noreferrer" aria-label="Share on Facebook"
              className={`${shareBtn} bg-[#1877F2]`}
            >
              <FacebookIcon size={17} aria-hidden />
            </a>
          </IconTip>
        </div>
        <p className="-mt-2 text-xs font-semibold uppercase tracking-wider text-ink/40">
          Your code: <span className="text-ink/70">{info.code}</span>
        </p>

        {/* Referrals */}
        {info.referrals.length > 0 && (
          <div>
            <h4 className="flex items-center gap-2 text-[11px] font-black uppercase tracking-[0.16em] text-ink/45">
              <Users size={14} aria-hidden /> Your referrals ({info.total})
            </h4>
            <ul className="mt-3 divide-y divide-black/[0.05]">
              {info.referrals.map((r, i) => (
                <li key={i} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                  <span className="min-w-0 truncate font-semibold text-ink">{r.name}</span>
                  {r.status === "earned" ? (
                    <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                      <Check size={12} aria-hidden /> Reward earned
                    </span>
                  ) : (
                    <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-yellow-light px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-yellow-dark">
                      <Clock size={12} aria-hidden /> Waiting for first order
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* My personal coupons */}
        <div>
          <h4 className="flex items-center gap-2 text-[11px] font-black uppercase tracking-[0.16em] text-ink/45">
            <Tag size={14} aria-hidden /> My coupons
          </h4>
          {coupons.length === 0 ? (
            <p className="mt-3 text-sm text-ink/55">
              No personal coupons yet. Refer a friend — your reward coupon appears here
              after their first order.
            </p>
          ) : (
            <ul className="mt-3 space-y-2.5">
              {coupons.map((c) => {
                const used = c.maxUses !== null && c.usedCount >= c.maxUses;
                const expired = c.expiresAt !== null && new Date(c.expiresAt) < new Date();
                const dead = used || expired || !c.isActive;
                return (
                  <li
                    key={c.id}
                    className={`flex flex-wrap items-center gap-3 rounded-2xl border border-dashed px-4 py-3 ${
                      dead ? "border-black/10 bg-sand opacity-60" : "border-accent/40 bg-pink-light"
                    }`}
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-display text-base font-black tracking-wide text-ink">
                        {c.code}
                      </span>
                      <span className="block text-xs font-medium text-ink/55">
                        {c.type === "percent" ? `${c.value}% off` : `${taka(c.value)} off`}
                        {c.minOrder > 0 && ` · min ${taka(c.minOrder)}`}
                        {c.source === "referral_reward" && " · referral reward"}
                        {c.source === "referral_welcome" && " · welcome coupon"}
                        {used ? " · used" : expired ? " · expired"
                          : c.expiresAt ? ` · until ${new Date(c.expiresAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}` : ""}
                      </span>
                    </span>
                    {!dead && (
                      <IconTip label="Copy coupon code">
                        <button
                          type="button"
                          aria-label={`Copy coupon code ${c.code}`}
                          onClick={() => copy(c.code, `Coupon ${c.code} copied`)}
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand text-white transition hover:bg-brand-dark"
                        >
                          {copied === `Coupon ${c.code} copied` ? <Check size={15} aria-hidden /> : <Copy size={15} aria-hidden />}
                        </button>
                      </IconTip>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
