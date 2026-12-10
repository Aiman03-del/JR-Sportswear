import type { ReactNode } from "react";
import { Reveal } from "./motion";

/** Shared shell for professional static pages (/about, /faq, policies…). */
export default function StaticPage({
  eyebrow,
  title,
  intro,
  children,
}: {
  eyebrow: string;
  title: string;
  intro?: string;
  children: ReactNode;
}) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:py-16">
      <Reveal>
        <p className="text-xs font-extrabold uppercase tracking-[0.22em] text-accent">{eyebrow}</p>
        <h1 className="mt-1.5 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">{title}</h1>
        {intro && <p className="mt-3 leading-relaxed text-ink/70">{intro}</p>}
      </Reveal>
      <Reveal delay={0.08} className="mt-8 space-y-6 leading-relaxed text-ink/80 [&_h2]:font-display [&_h2]:text-xl [&_h2]:font-extrabold [&_h2]:tracking-tight [&_h2]:text-ink [&_li]:ml-5 [&_li]:list-disc [&_a]:font-semibold [&_a]:text-brand [&_a:hover]:underline">
        {children}
      </Reveal>
    </div>
  );
}
