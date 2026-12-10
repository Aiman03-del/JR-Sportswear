"use client";
import Link from "next/link";
import { useSiteSettings } from "@/lib/settings";

/**
 * Store logo. If the owner uploads a logo in /admin/settings it is used
 * everywhere (header, footer, admin); otherwise a clean text logo with
 * the store name + tagline from settings is shown.
 */
export function LogoMark({ className = "h-10 w-10" }: { className?: string }) {
  const { settings } = useSiteSettings();
  if (settings.logoUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={settings.logoUrl}
        alt=""
        aria-hidden
        className={`shrink-0 rounded-xl bg-white object-contain shadow ${className}`}
      />
    );
  }
  const initials = settings.storeName
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w.charAt(0).toUpperCase())
    .join("");
  return (
    <span
      aria-hidden
      className={`flex shrink-0 items-center justify-center rounded-xl bg-white font-display text-[15px] font-black tracking-tight text-brand shadow ${className}`}
    >
      {initials || "JR"}
    </span>
  );
}

export default function Logo({
  dark = false,
  href = "/",
  markClassName,
}: {
  /** true on light backgrounds (dark text), false on the green header/footer */
  dark?: boolean;
  href?: string | null;
  markClassName?: string;
}) {
  const { settings } = useSiteSettings();
  const inner = settings.logoUrl ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={settings.logoUrl}
      alt={settings.storeName}
      className="h-11 w-auto max-w-[180px] rounded-lg object-contain"
    />
  ) : (
    <>
      <LogoMark className={markClassName} />
      <span className="leading-tight">
        <span
          className={`block whitespace-nowrap font-display text-base font-extrabold tracking-tight sm:text-lg ${
            dark ? "text-ink" : "text-white"
          }`}
        >
          {settings.storeName}
        </span>
        <span className={`hidden text-[11px] sm:block ${dark ? "text-ink/55" : "text-white/70"}`}>
          {settings.tagline}
        </span>
      </span>
    </>
  );
  if (!href) return <span className="flex items-center gap-2.5">{inner}</span>;
  return (
    <Link
      href={href}
      className="flex items-center gap-2.5"
      aria-label={`${settings.storeName} — home`}
    >
      {inner}
    </Link>
  );
}
