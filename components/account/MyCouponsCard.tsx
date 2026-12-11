"use client";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Check, Copy, Tag } from "../icons";
import { IconTip } from "@/components/ui/tooltip";
import { Skeleton } from "./AccountUI";
import { getMyCoupons } from "@/lib/api";
import { taka, type Coupon } from "@/lib/types";

/** Personal coupons for this account (general store coupons still work at checkout). */
export default function MyCouponsCard({ email }: { email: string }) {
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    getMyCoupons(email)
      .then((c) => live && setCoupons(c))
      .catch(() => {})
      .finally(() => live && setLoading(false));
    return () => { live = false; };
  }, [email]);

  const copy = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(code);
      toast.success("Copied", { description: `Coupon ${code} copied` });
      setTimeout(() => setCopied(null), 2000);
    } catch {
      toast.error("Copy failed", { description: "Long-press the code to copy it manually." });
    }
  };

  return (
    <section className="rounded-[24px] border border-black/[0.06] bg-white p-6 shadow-card">
      <h3 className="flex items-center gap-2 text-[11px] font-black uppercase tracking-[0.16em] text-ink/45">
        <Tag size={14} aria-hidden /> My coupons
      </h3>
      {loading ? (
        <Skeleton className="mt-4 h-12 w-full" />
      ) : coupons.length === 0 ? (
        <p className="mt-3 text-sm text-ink/55">
          No personal coupons yet. Coupons from the store will appear here.
        </p>
      ) : (
        <ul className="mt-4 space-y-2.5">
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
                    {used ? " · used" : expired ? " · expired"
                      : c.expiresAt ? ` · until ${new Date(c.expiresAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}` : ""}
                  </span>
                </span>
                {!dead && (
                  <IconTip label="Copy coupon code">
                    <button
                      type="button"
                      aria-label={`Copy coupon code ${c.code}`}
                      onClick={() => copy(c.code)}
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand text-white transition hover:bg-brand-dark"
                    >
                      {copied === c.code ? <Check size={15} aria-hidden /> : <Copy size={15} aria-hidden />}
                    </button>
                  </IconTip>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
