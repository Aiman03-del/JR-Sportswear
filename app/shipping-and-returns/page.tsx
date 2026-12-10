import type { Metadata } from "next";
import Link from "next/link";
import StaticPage from "@/components/StaticPage";
import { site } from "@/lib/site";
import { taka } from "@/lib/types";

export const metadata: Metadata = {
  title: "Shipping & Returns | JR Sportswear",
  description: "Delivery charges, delivery times and 7-day size exchange policy at JR Sportswear.",
};

export default function ShippingReturnsPage() {
  return (
    <StaticPage eyebrow="Delivery & Exchange" title="Shipping & Returns">
      <section>
        <h2>Delivery charges &amp; times</h2>
        <ul>
          <li>Inside Dhaka: {taka(site.delivery.insideDhaka)}</li>
          <li>Outside Dhaka: {taka(site.delivery.outsideDhaka)}</li>
          <li>Delivery usually takes {site.delivery.days}, anywhere in Bangladesh.</li>
          <li>We call to confirm every order before dispatch. Track yours on the <Link href="/track">Track Order</Link> page.</li>
        </ul>
      </section>
      <section>
        <h2>Payment</h2>
        <p>Cash on delivery, or bKash (we share the number on the confirmation call). No advance is needed for cash on delivery.</p>
      </section>
      <section>
        <h2>Size exchange</h2>
        <p>Unused jerseys can be exchanged for another size within 7 days of delivery. Keep the packaging intact and message us with your order code via the <Link href="/contact">contact page</Link>.</p>
      </section>
      <section>
        <h2>Damaged or wrong item</h2>
        <p>Every kit is checked before dispatch. If anything still arrives damaged or wrong, contact us within 7 days with your order code and a photo, and we will replace it or refund you.</p>
      </section>
    </StaticPage>
  );
}
