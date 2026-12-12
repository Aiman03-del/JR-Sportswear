import type { Metadata } from "next";
import Link from "next/link";
import StaticPage from "@/components/StaticPage";
import { FaqList } from "@/components/storefront/FaqList";

export const metadata: Metadata = {
  title: "FAQ | JR Sportswear",
  description: "Ordering, delivery charges, payment methods, size exchange and size guide for JR Sportswear jerseys.",
  alternates: { canonical: "/faq" },
  openGraph: { url: "/faq" },
};

export default function FaqPage() {
  return (
    <StaticPage eyebrow="Good to Know" title="Frequently Asked Questions"
      intro="Everything about ordering, delivery, payment and sizes. Still stuck? Contact us.">
      <FaqList />
      <p>More help: <Link href="/contact">Contact Us</Link> · <Link href="/shipping-and-returns">Shipping &amp; Returns</Link> · <Link href="/track">Track Order</Link></p>
    </StaticPage>
  );
}
