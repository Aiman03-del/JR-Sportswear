"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCategories } from "@/lib/use-categories";
import { useAuth } from "@/lib/auth";
import { FooterBrand } from "./FooterBrand";
import { FooterLinkColumn } from "./FooterLinkColumn";
import { FooterNewsletter } from "./FooterNewsletter";
import { FooterBottomBar } from "./FooterBottomBar";

// Smart footer — important links only, auth-aware:
// logged-out visitors see a small Login / Create Account CTA;
// logged-in users never see login/signup links in the footer.
export default function Footer() {
  const pathname = usePathname();
  const { user, loading } = useAuth();
  const categories = useCategories();
  if (pathname.startsWith("/admin")) return null;

  return (
    <footer className="bg-brand-dark text-white/80">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:py-16 lg:gap-12 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr_1.4fr]">
        <FooterBrand />
        <FooterLinkColumn
          title="Shop"
          links={[
            { label: "Shop All Jerseys", href: "/shop" },
            ...categories.map((c) => ({ label: c.name, href: `/category/${c.slug}` })),
          ]}
        />
        <FooterLinkColumn
          title="Help"
          links={[
            { label: "Track Order", href: "/track" },
            { label: "Shipping & Returns", href: "/shipping-and-returns" },
            { label: "FAQ", href: "/faq" },
            { label: "Contact Us", href: "/contact" },
          ]}
        />
        <FooterLinkColumn
          title="Company"
          links={[
            { label: "About Us", href: "/about" },
            { label: "Privacy Policy", href: "/privacy-policy" },
            { label: "Terms & Conditions", href: "/terms" },
          ]}
        />
        <div className="space-y-8">
          <FooterNewsletter />
          {!loading && !user && (
            <div className="rounded-2xl bg-white/[0.06] p-4">
              <p className="text-sm font-bold text-white">Faster checkout, order history</p>
              <p className="mt-1 text-sm">Create a free account to track every order in one place.</p>
              <div className="mt-3 flex gap-2.5">
                <Link href="/signup" className="rounded-lg bg-accent px-4 py-2 text-sm font-bold text-white transition hover:bg-accent-dark">
                  Create Account
                </Link>
                <Link href="/login" className="rounded-lg border border-white/25 px-4 py-2 text-sm font-bold text-white transition hover:bg-white/10">
                  Login
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
      <FooterBottomBar />
    </footer>
  );
}
