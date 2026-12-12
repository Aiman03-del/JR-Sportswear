import type { Metadata } from "next";
import Link from "next/link";
import StaticPage from "@/components/StaticPage";
import ContactCards from "@/components/ContactCards";

export const metadata: Metadata = {
  title: "About Us | JR Sportswear",
  description: "JR Sportswear is a Bangladesh jersey store for club, national team and retro football kits with cash on delivery.",
  alternates: { canonical: "/about" },
  openGraph: { url: "/about" },
};

export default function AboutPage() {
  return (
    <StaticPage eyebrow="Our Story" title="About JR Sportswear"
      intro="JR Sportswear sells premium football jerseys in Bangladesh — a short, curated collection of club, national team and retro kits, checked by hand before dispatch.">
      <section>
        <h2>What we do</h2>
        <p>We stock player-version jerseys in the colours Bangladeshi fans actually wear, at honest BDT prices with cash on delivery anywhere in the country. No hundreds of random kits, no fake discounts — a small collection, done properly.</p>
      </section>
      <section>
        <h2>How ordering works</h2>
        <ul>
          <li>Pick your jersey and size in the <Link href="/shop">shop</Link> and check out with your name, mobile number and address.</li>
          <li>We call to confirm your order, then pack and dispatch it.</li>
          <li>Pay cash on delivery (or bKash) when your jersey arrives.</li>
        </ul>
      </section>
      <section>
        <h2>Talk to us</h2>
        <p>Questions about sizes, stock or an order? See the <Link href="/faq">FAQ</Link> or reach us below.</p>
        <div className="mt-5"><ContactCards /></div>
      </section>
    </StaticPage>
  );
}
