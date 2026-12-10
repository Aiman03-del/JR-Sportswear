import type { Metadata } from "next";
import Link from "next/link";
import { Mail, MapPin, PackageSearch, Phone } from "lucide-react";
import StaticPage from "@/components/StaticPage";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Contact Us | JR Sportswear",
  description: "Contact JR Sportswear for jersey sizes, stock, delivery and order help.",
};

export default function ContactPage() {
  const cards = [
    { icon: Phone, title: "Call / WhatsApp", value: site.phone, href: site.phoneHref },
    { icon: Mail, title: "Email", value: site.email, href: `mailto:${site.email}` },
    { icon: MapPin, title: "Delivery Area", value: site.address, href: "/shipping-and-returns" },
    { icon: PackageSearch, title: "Track an Order", value: "Order code + mobile number", href: "/track" },
  ];
  return (
    <StaticPage eyebrow="We Reply Fast" title="Contact Us"
      intro="Questions about sizes, stock, delivery or an existing order — reach us any of these ways.">
      <div className="grid gap-4 sm:grid-cols-2">
        {cards.map(({ icon: Icon, title, value, href }) => (
          <a key={title} href={href} className="rounded-2xl border border-black/[0.06] bg-white p-5 shadow-card transition hover:shadow-lift">
            <span className="inline-block rounded-xl bg-brand-light p-2.5 text-brand"><Icon size={20} /></span>
            <span className="mt-3 block font-display font-extrabold text-ink">{title}</span>
            <span className="mt-1 block text-sm">{value}</span>
          </a>
        ))}
      </div>
      <p>Before you ask, the <Link href="/faq">FAQ page</Link> covers ordering, delivery charges, payment and size exchange.</p>
    </StaticPage>
  );
}
