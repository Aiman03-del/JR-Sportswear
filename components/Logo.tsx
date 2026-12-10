import Link from "next/link";

/**
 * TEMPORARY text logo for JR Sportswear (Siam will provide the real logo later).
 * To swap in the real logo: replace the monogram + wordmark markup below with
 * an <img src="/logo.png" ... /> (put his file in public/logo.png) — header,
 * footer and admin all use this one component, so one edit updates everywhere.
 * Also replace app/icon.svg (favicon) with his logo.
 */
export function LogoMark({ className = "h-10 w-10" }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={`flex shrink-0 items-center justify-center rounded-xl bg-white font-display text-[15px] font-black tracking-tight text-brand shadow ${className}`}
    >
      JR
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
  const inner = (
    <>
      <LogoMark className={markClassName} />
      <span className="leading-tight">
        <span
          className={`block whitespace-nowrap font-display text-base font-extrabold tracking-tight sm:text-lg ${
            dark ? "text-ink" : "text-white"
          }`}
        >
          JR <span className={dark ? "text-accent" : "text-red-300"}>Sportswear</span>
        </span>
        <span className={`hidden text-[11px] sm:block ${dark ? "text-ink/55" : "text-white/70"}`}>
          Premium jerseys, honest prices
        </span>
      </span>
    </>
  );
  if (!href) return <span className="flex items-center gap-2.5">{inner}</span>;
  return (
    <Link href={href} className="flex items-center gap-2.5" aria-label="JR Sportswear — home">
      {inner}
    </Link>
  );
}
