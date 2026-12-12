import type { Metadata } from "next";
import { CustomJerseyBuilder } from "@/components/storefront/custom-jersey/CustomJerseyBuilder";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: `Custom Jersey — ${site.name}`,
  description: "Create a custom jersey with your name and number, or upload your own design. Cash on delivery all over Bangladesh.",
  alternates: { canonical: "/custom-jersey" },
  openGraph: { url: "/custom-jersey" },
};

export default function CustomJerseyPage() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-12 sm:py-20">
      <p className="text-xs font-extrabold uppercase tracking-[0.22em] text-accent">Custom Jersey</p>
      <h1 className="sport-heading mt-1.5 text-4xl sm:text-5xl">
        Make a jersey <span className="text-accent">in your name</span>
      </h1>
      <p className="mt-3 max-w-2xl text-ink/65">
        Design it here with your name and number, or upload a design you already have —
        we will make it for you. You can also order in bulk for your team.
      </p>
      <div className="mt-9">
        <CustomJerseyBuilder />
      </div>
    </section>
  );
}
