"use client";
import { FacebookIcon, WhatsappIcon } from "./icons";
import type { Product } from "@/lib/types";
import { useSiteSettings } from "@/lib/settings";
import { site } from "@/lib/site";
import { IconTip } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

/**
 * WhatsApp + Facebook contact buttons for a product (detail page & quick view).
 * Number/link come from Admin Settings (site_settings in DB) — each button
 * hides itself when its setting is empty. WhatsApp opens a chat with the
 * product name, link and price prefilled so the customer can order directly.
 */
export default function ProductContactButtons({
  product,
  className,
}: {
  product: Product;
  className?: string;
}) {
  const { settings } = useSiteSettings();

  const waDigits = settings.whatsappNumber.replace(/[^\d]/g, "").replace(/^0/, "880");
  const productUrl = `${site.url.replace(/\/+$/, "")}/product/${product.slug}`;
  const waText = `Hi, I want to order: ${product.name} ${productUrl} Price Tk ${product.price.toLocaleString("en-IN")}`;
  const waHref = waDigits.length >= 10
    ? `https://wa.me/${waDigits}?text=${encodeURIComponent(waText)}`
    : "";
  const fbHref = /^https?:\/\//i.test(settings.facebookUrl.trim())
    ? settings.facebookUrl.trim()
    : "";

  if (!waHref && !fbHref) return null;

  const btn =
    "inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white shadow transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand/25";

  return (
    <div className={cn("flex items-center gap-2", className)}>
      <span className="text-sm font-semibold text-ink/60">Order via</span>
      {waHref && (
        <IconTip label="Order on WhatsApp">
          <a
            href={waHref}
            target="_blank"
            rel="noreferrer"
            aria-label={`Order ${product.name} on WhatsApp`}
            className={cn(btn, "bg-[#25D366]")}
          >
            <WhatsappIcon size={20} aria-hidden />
          </a>
        </IconTip>
      )}
      {fbHref && (
        <IconTip label="Message on Facebook">
          <a
            href={fbHref}
            target="_blank"
            rel="noreferrer"
            aria-label="Message us on Facebook"
            className={cn(btn, "bg-[#1877F2]")}
          >
            <FacebookIcon size={18} aria-hidden />
          </a>
        </IconTip>
      )}
    </div>
  );
}
