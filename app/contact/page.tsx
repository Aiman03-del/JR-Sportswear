import type { Metadata } from "next";
import Link from "next/link";
import StaticPage from "@/components/StaticPage";
import ContactCards from "@/components/ContactCards";

export const metadata: Metadata = {
  title: "Contact Us | JR Sportswear",
  description: "Contact JR Sportswear for jersey sizes, stock, delivery and order help.",
  alternates: { canonical: "/contact" },
  openGraph: { url: "/contact" },
};

export default function ContactPage() {
  return (
    <StaticPage eyebrow="We Reply Fast" title="Contact Us"
      intro="Questions about sizes, stock, delivery or an existing order — reach us any of these ways.">
      <ContactCards />
      <p>Before you ask, the <Link href="/faq">FAQ page</Link> covers ordering, delivery charges, payment and size exchange.</p>
    </StaticPage>
  );
}
