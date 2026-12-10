"use client";
import Link from "next/link";
import { useSiteSettings } from "@/lib/settings";

/**
 * Store logo. Default is the client's real shield logo (/logo.jpg),
 * shown in a rounded badge so its white corners look intentional on
 * dark surfaces. If the owner uploads a logo in /admin/settings, that
 * uploaded logo replaces the default everywhere.
 */
export const DEFAULT_LOGO = "/logo.jpg";
export function LogoMark({ className = "h-9 w-9 sm:h-10 sm:w-10" }: { className?: string }) {
  const { settings } = useSiteSettings();
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={settings.logoUrl || DEFAULT_LOGO}
      alt=""
      aria-hidden
      className={`shrink-0 rounded-2xl bg-white object-cover shadow ring-2 ring-gold/70 ${className}`}
    />
  );
}

export default function Logo({
  dark = false,
  href = "/",
  markClassName,
}: {
  /** true on light backgrounds (dark text), false on the black header/footer */
  dark?: boolean;
  href?: string | null;
  markClassName?: string;
}) {
  const { settings } = useSiteSettings();
  const inner = (
    <>
      <LogoMark className={markClassName} />
      <span className="leading-tight">
        <span
          className={`block whitespace-nowrap font-display text-[15px] font-black uppercase italic tracking-tight sm:text-lg ${
            dark ? "text-ink" : "text-white"
          }`}
        >
          {settings.storeName.split(/\s+/)[0]}{" "}
          <span className={dark ? "text-accent" : "text-gold"}>
            {settings.storeName.split(/\s+/).slice(1).join(" ")}
          </span>
        </span>
        <span className={`hidden text-[11px] sm:block ${dark ? "text-ink/55" : "text-white/70"}`}>
          {settings.tagline}
        </span>
      </span>
    </>
  );
  if (!href) return <span className="flex min-w-0 items-center gap-2 sm:gap-2.5">{inner}</span>;
  return (
    <Link
      href={href}
      className="flex min-w-0 items-center gap-2 sm:gap-2.5"
      aria-label={`${settings.storeName} — home`}
    >
      {inner}
    </Link>
  );
}
