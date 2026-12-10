import type { Metadata } from "next";
import { CustomJerseyBuilder } from "@/components/storefront/custom-jersey/CustomJerseyBuilder";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: `Custom Jersey — ${site.name}`,
  description: "নিজের নাম আর নম্বর দিয়ে কাস্টম জার্সি বানান। Live preview, cash on delivery all over Bangladesh.",
};

export default function CustomJerseyPage() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-12 sm:py-16">
      <p className="text-xs font-extrabold uppercase tracking-[0.22em] text-accent">Custom Jersey</p>
      <h1 className="sport-heading mt-1.5 text-4xl sm:text-5xl">
        নিজের নামে <span className="text-accent">জার্সি বানান</span>
      </h1>
      <p className="mt-3 max-w-2xl text-ink/65">
        পছন্দের রঙ বেছে নিন, পেছনে নিজের নাম আর নম্বর বসান, live preview দেখে অর্ডার করুন।
        টিমের জন্য একসাথে অনেকগুলোও অর্ডার করা যাবে।
      </p>
      <div className="mt-9">
        <CustomJerseyBuilder />
      </div>
    </section>
  );
}
