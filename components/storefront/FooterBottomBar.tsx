"use client";
import { Banknote, Truck, Wallet } from "../icons";
import { useSiteSettings } from "@/lib/settings";

// Footer bottom bar: payment/delivery notes + copyright.
export function FooterBottomBar() {
  const { settings } = useSiteSettings();
  return (
    <div className="border-t border-white/10">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-7 gap-y-2 px-4 py-4 text-xs font-semibold text-white/70 sm:justify-between">
        <span className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
          <span className="flex items-center gap-1.5"><Banknote size={15} className="text-gold" aria-hidden /> Cash on Delivery</span>
          <span className="flex items-center gap-1.5"><Wallet size={15} className="text-gold" aria-hidden /> bKash accepted</span>
          <span className="flex items-center gap-1.5"><Truck size={15} className="text-gold" aria-hidden /> Delivery all over Bangladesh</span>
        </span>
        <span className="text-white/50">
          © {new Date().getFullYear()} {settings.storeName}. All rights reserved.
        </span>
      </div>
    </div>
  );
}
export default FooterBottomBar;
