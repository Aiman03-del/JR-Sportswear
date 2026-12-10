import type { Metadata } from "next";
import Link from "next/link";
import StaticPage from "@/components/StaticPage";
import { faqs } from "@/lib/data";

export const metadata: Metadata = {
  title: "FAQ | JR Sportswear",
  description: "Ordering, delivery charges, payment methods, size exchange and size guide for JR Sportswear jerseys.",
};

export default function FaqPage() {
  return (
    <StaticPage eyebrow="Good to Know" title="Frequently Asked Questions"
      intro="Everything about ordering, delivery, payment and sizes. Still stuck? Contact us.">
      {faqs.map((f) => (
        <section key={f.q} className="rounded-2xl border border-black/[0.06] bg-white p-6 shadow-card">
          <h2>{f.q}</h2>
          <p className="mt-2">{f.a}</p>
        </section>
      ))}
      <p>More help: <Link href="/contact">Contact Us</Link> · <Link href="/shipping-and-returns">Shipping &amp; Returns</Link> · <Link href="/track">Track Order</Link></p>
    </StaticPage>
  );
}
