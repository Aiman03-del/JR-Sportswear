import type { Metadata } from "next";
import Link from "next/link";
import StaticPage from "@/components/StaticPage";

export const metadata: Metadata = {
  title: "Privacy Policy | JR Sportswear",
  description: "How JR Sportswear collects and uses your information for orders and accounts.",
  alternates: { canonical: "/privacy-policy" },
  openGraph: { url: "/privacy-policy" },
};

export default function PrivacyPage() {
  return (
    <StaticPage eyebrow="Your Data" title="Privacy Policy"
      intro="This page explains what information JR Sportswear collects and why. We only collect what we need to sell and deliver jerseys.">
      <section>
        <h2>What we collect</h2>
        <ul>
          <li><b>Order details:</b> name, mobile number, delivery address and email (optional) — used to confirm, deliver and support your order.</li>
          <li><b>Account details:</b> if you create an account, your name, email and profile photo from Google or email signup — used for login and showing your orders.</li>
          <li><b>Cart &amp; wishlist:</b> stored in your own browser, not on our servers.</li>
          <li><b>Newsletter:</b> if you subscribe, your email address — used only to send new-drop alerts and offers. You can ask us to remove it at any time.</li>
          <li><b>Reviews:</b> if you write a product review, your display name, rating and comment, shown on the product page after approval.</li>
        </ul>
      </section>
      <section>
        <h2>How we use it</h2>
        <p>To process and deliver orders, call to confirm, handle size exchanges, and show your order history when you are logged in. We do not sell your personal information.</p>
      </section>
      <section>
        <h2>Where it is stored</h2>
        <p>Orders and accounts are stored in Supabase (our database and auth provider) with access rules so customers can only see their own orders and only the store admin can manage products and orders.</p>
      </section>
      <section>
        <h2>Service providers</h2>
        <p>We use trusted providers to run the store: Supabase (database and login), ImageKit (product images), Brevo (account emails such as confirmation and password reset) and Google (optional Google sign-in). These providers process your information only to provide their service to us.</p>
      </section>
      <section>
        <h2>Your choices</h2>
        <p>You can check out as a guest without an account. To ask about, correct or delete your information, contact us via the <Link href="/contact">contact page</Link>.</p>
      </section>
    </StaticPage>
  );
}
