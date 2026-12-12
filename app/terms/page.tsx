import type { Metadata } from "next";
import Link from "next/link";
import StaticPage from "@/components/StaticPage";

export const metadata: Metadata = {
  title: "Terms & Conditions | JR Sportswear",
  description: "Terms for ordering jerseys from JR Sportswear: prices, confirmation, delivery, payment and exchange.",
  alternates: { canonical: "/terms" },
  openGraph: { url: "/terms" },
};

export default function TermsPage() {
  return (
    <StaticPage eyebrow="The Fine Print" title="Terms & Conditions"
      intro="By placing an order on JR Sportswear you agree to these terms.">
      <section>
        <h2>Orders &amp; confirmation</h2>
        <p>Every order is confirmed by a phone call before dispatch. If we cannot reach you, the order may be cancelled. Please give a correct mobile number and full delivery address at checkout.</p>
      </section>
      <section>
        <h2>Prices &amp; payment</h2>
        <p>Prices are in Bangladeshi taka (BDT) and shown on each product page. Delivery charges are added at checkout. Payment is cash on delivery or bKash as agreed on the confirmation call.</p>
      </section>
      <section>
        <h2>Delivery &amp; exchange</h2>
        <p>Delivery times and charges, plus the 7-day size exchange, are described on the <Link href="/shipping-and-returns">Shipping &amp; Returns</Link> page.</p>
      </section>
      <section>
        <h2>Accounts</h2>
        <p>You are responsible for activity under your account. Keep your login safe and tell us via the contact page if you think someone else is using it.</p>
      </section>
      <section>
        <h2>Custom jerseys</h2>
        <p>Custom jerseys are made to order with the name, number, colours and logo you provide. Please check spelling and numbers carefully before ordering — custom items cannot be exchanged for a change of mind, only if we make a mistake or the item arrives damaged. Custom orders may take longer than regular delivery; we confirm the timeline on the confirmation call.</p>
      </section>
      <section>
        <h2>Cancellation</h2>
        <p>You can cancel a regular order free of charge any time before dispatch. Once an order has been dispatched, please contact us as soon as possible and we will do our best to help.</p>
      </section>
      <section>
        <h2>Product photos &amp; colours</h2>
        <p>We photograph and check every kit before dispatch. Small colour differences can happen between screens and fabric.</p>
      </section>
          <section>
        <h2>Changes to these terms</h2>
        <p>We may update these terms from time to time. The version published on this page at the time you place your order is the one that applies to that order. Questions about these terms? Reach us via the <Link href="/contact">contact page</Link>.</p>
      </section>
    </StaticPage>
  );
}
